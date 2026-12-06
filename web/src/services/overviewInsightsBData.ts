// Server reads for the Overview insight cards B (monthly letter, months in USD, check-in prompt).
import { db } from './supabase';
import { unwrapList } from './referenceData';
import { cairoDay, type WeekWindow } from './checkinCalc';
import { fetchDoneWeeks } from './checkinService';
import { SPEND_KINDS } from './kinds';
import type { MonthlyLetter, MonthlyTotals } from '../types/domain';

export type LetterRow = Pick<MonthlyLetter, 'lang' | 'body' | 'created_at'>;
export type UsdTotalRow = Pick<MonthlyTotals, 'month' | 'spent_egp'>;
export interface PromptRows { count: number; done: string[] }

const DAY = 864e5;

/** The stored letters (one per language) of a month. Never written here. */
export const fetchLetters = async (month: string): Promise<LetterRow[]> =>
  unwrapList(await db.from('monthly_letters').select('lang, body, created_at').eq('month', `${month}-01`));

/** Totals of the newest 4 months. */
export const fetchUsdTotals = async (): Promise<UsdTotalRow[]> =>
  unwrapList(await db.from('v_monthly_totals').select('month, spent_egp').order('month', { ascending: false }).limit(4));

/** Spending rows of the target week (wide by a day each side; the Cairo date decides) and the finished weeks. */
export async function fetchPromptRows(w: WeekWindow): Promise<PromptRows> {
  const lo = new Date(Date.parse(`${w.start}T00:00:00Z`) - DAY).toISOString();
  const hi = new Date(Date.parse(`${w.end}T00:00:00Z`) + 2 * DAY).toISOString();
  const [tx, done] = await Promise.all([
    db.from('v_transactions').select('id, occurred_at').in('kind', [...SPEND_KINDS]).gte('occurred_at', lo).lt('occurred_at', hi),
    fetchDoneWeeks(),
  ]);
  const count = unwrapList(tx).filter((r) => { if (!r.occurred_at) return false; const d = cairoDay(r.occurred_at); return d >= w.start && d <= w.end; }).length;
  return { count, done };
}
