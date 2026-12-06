// Pure: what insight cards B show (monthly letter, months in USD, check-in prompt) and which cards fit on the page.
import { streak, type WeekWindow } from './checkinCalc';
import { isOn, type FlagKey, type FlagState } from './flags';
import { prevMonth, type Lang } from './format';
import { convert, rateNotice } from './overviewCalc';
import { monthRate } from './referenceHelpers';
import type { LetterRow, UsdTotalRow } from './overviewInsightsBData';
import type { Rate } from '../types/domain';

/** Insight cards in page order. The old Overview showed at most two at a time. */
export const INSIGHT_ORDER: readonly FlagKey[] = ['checkin', 'left_today', 'usd_view', 'heatmap', 'cash_check', 'letter', 'fees', 'worth_it'];
export const MAX_INSIGHTS = 2;

/** Flagged cards that will show, first two only. A hidden "left today" gives its place to the next card. */
export const shownInsights = (flags: FlagState, leftTodayHidden: boolean): FlagKey[] =>
  INSIGHT_ORDER.filter((k) => isOn(flags, k) && !(k === 'left_today' && leftTodayHidden)).slice(0, MAX_INSIGHTS);

/** 12 months ending at `last`, ascending. */
export function letterMonths(last: string): string[] {
  const a = [last];
  while (a.length < 12) a.unshift(prevMonth(a[0] ?? last));
  return a;
}

export type LetterView =
  | { kind: 'text'; paragraphs: string[]; lang: Lang; writtenOn: string; translated: boolean }
  | { kind: 'open' }
  | { kind: 'none' };

const asLang = (l: string): Lang => (l === 'ar' ? 'ar' : 'en');

/** The letter in the reading language, else any stored one. A month not yet over cannot have a letter. */
export function letterView(rows: readonly LetterRow[], lang: Lang, month: string, now: string): LetterView {
  const row = rows.find((r) => r.lang === lang) ?? rows[0];
  if (row) {
    const l = asLang(row.lang);
    return { kind: 'text', paragraphs: row.body.split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean), lang: l, writtenOn: row.created_at, translated: l !== lang };
  }
  return month >= now ? { kind: 'open' } : { kind: 'none' };
}

export interface UsdRow { month: string; egp: number; rate: number | null; usd: number | null; state: 'missing' | 'estimated' | 'none' }

/** Each month's EGP total at that month's stored rate. */
export const usdRows = (totals: readonly UsdTotalRow[], rates: readonly Rate[]): UsdRow[] =>
  totals.map((r) => {
    const mr = monthRate(rates, r.month ?? '');
    const state = rateNotice(mr), rate = Number(mr?.egp_per_usd) || null;
    return { month: r.month ?? '', egp: Number(r.spent_egp ?? 0), rate: state === 'missing' ? null : rate, usd: convert(r.spent_egp, rate), state };
  });

export type PromptView =
  | { kind: 'done'; streak: number }
  | { kind: 'none'; streak: number }
  | { kind: 'due'; streak: number; count: number; left: number; resume: boolean };

/** Weekly check-in prompt: finished, nothing to check, or due (resumable from the answers kept on this device). */
export function promptView(count: number, done: readonly string[], w: WeekWindow, answered: number): PromptView {
  const s = streak(done, w.start);
  if (done.includes(w.start)) return { kind: 'done', streak: s };
  if (!count) return { kind: 'none', streak: s };
  return { kind: 'due', streak: s, count, left: Math.max(count - answered, 0), resume: answered > 0 };
}
