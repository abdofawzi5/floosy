import { db } from './supabase';
import { prevMonth } from './format';
import { unwrapList } from './referenceData';
import type { MonthlyTotals } from '../types/domain';
import type { SpendingRow } from './unusualCalc';

/** Every month that has a totals row, oldest first: feeds the month picker. */
export const fetchMonthlyTotals = async (): Promise<MonthlyTotals[]> =>
  unwrapList(await db.from('v_monthly_totals').select('*').order('month'));

/** The month's totals row and the one before it (for the change chip). Missing rows are null. */
export async function fetchKpiRows(month: string): Promise<{ row: MonthlyTotals | null; prev: MonthlyTotals | null }> {
  const rows = unwrapList(await db.from('v_monthly_totals').select('*').in('month', [month, prevMonth(month)]));
  return { row: rows.find((r) => r.month === month) ?? null, prev: rows.find((r) => r.month === prevMonth(month)) ?? null };
}

/** Day of the newest bank SMS ('YYYY-MM-DD'), or null. Optional cue: a failure just hides it. */
export async function fetchLatestBankSms(): Promise<string | null> {
  const { data } = await db.from('v_transactions').select('occurred_at').neq('source', 'manual').order('occurred_at', { ascending: false }).limit(1);
  return data?.[0]?.occurred_at?.slice(0, 10) ?? null;
}

/** Merchants waiting for a category (the "Needs a look" row). */
export async function fetchReviewCount(): Promise<number> {
  const { count, error } = await db.from('v_review').select('*', { count: 'exact', head: true });
  if (error) throw new Error(error.message);
  return count ?? 0;
}

/** The month and the 3 before it, for the "higher than usual" lines. */
export const fetchHistoryRows = async (month: string): Promise<SpendingRow[]> =>
  unwrapList(await db.from('v_spending').select('occurred_at,category_id,spend_amount').gte('month', prevMonth(prevMonth(prevMonth(month)))).lte('month', month).limit(5000));
