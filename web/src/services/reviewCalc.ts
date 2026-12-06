// Review inbox helpers. Pure: no DOM, no fetch.
import type { ReviewItem } from '../types/domain';
import { REVIEW_FROM } from './reviewMissingCalc';

export type ReviewRow = { merchant_id: string; example_sms: string | null; last_seen: string | null; total_egp: number; tx_count: number };

/** Review never asks about data older than REVIEW_FROM (owner rule); a row with no date is kept. */
export function reviewRows(items: ReviewItem[]): ReviewRow[] {
  const rows: ReviewRow[] = [];
  for (const r of items) {
    if (r.merchant_id && (!r.last_seen || r.last_seen >= REVIEW_FROM)) {
      rows.push({ merchant_id: r.merchant_id, example_sms: r.example_sms, last_seen: r.last_seen, total_egp: Number(r.total_egp ?? 0), tx_count: r.tx_count ?? 0 });
    }
  }
  return rows;
}

// Postgres ARE (`~*`) lacks these JS-only forms; the rule would pass here, then fail in the database on every merchant insert.
const NOT_ARE = /\(\?<[=!a-zA-Z_]|\\k<|\\[pP]\{|^\/.+\/[a-z]+$/;
/** True when a "re:" pattern uses syntax the database cannot read (lookbehind, named groups, \k<, \p{, /flags). */
export const unsupportedSyntax = (pattern: string): boolean => pattern.startsWith('re:') && NOT_ARE.test(pattern.slice(3));

/** Same test as the database rule_category: plain text = case-insensitive contains, "re:" = regex. A bad regex gives null. */
export function matches(pattern: string, merchantId: string): boolean | null {
  if (!pattern.startsWith('re:')) return merchantId.toUpperCase().includes(pattern.toUpperCase());
  if (unsupportedSyntax(pattern)) return null;
  try { return new RegExp(pattern.slice(3), 'i').test(merchantId); } catch { return null; }
}

export type RuleIssue = 'empty' | 'invalid' | 'unsupported' | 'nomatch';

/** The trimmed pattern and why it cannot be saved for this merchant (null = fine). */
export function checkRule(merchantId: string, raw: string): { pattern: string; issue: RuleIssue | null } {
  const pattern = raw.trim();
  if (!pattern) return { pattern, issue: 'empty' };
  if (unsupportedSyntax(pattern)) return { pattern, issue: 'unsupported' };
  const hit = matches(pattern, merchantId);
  return { pattern, issue: hit === null ? 'invalid' : hit ? null : 'nomatch' };
}

/** Other inbox merchants a valid pattern would also catch. */
export const otherMatches = (pattern: string, ids: readonly string[], skip: readonly string[]): string[] =>
  ids.filter((id) => !skip.includes(id) && matches(pattern, id) === true);
