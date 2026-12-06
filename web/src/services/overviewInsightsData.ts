// Server reads for the Overview insight cards (left today, heatmap, bank fees, cash check).
import { db } from './supabase';
import { unwrapList } from './referenceData';
import type { MonthlyTotals, Transaction } from '../types/domain';

export type CategorySpendRow = Pick<Transaction, 'category_id' | 'spend_amount' | 'occurred_at'>;
export type CashTxRow = Pick<Transaction, 'id' | 'kind' | 'occurred_at' | 'amount_egp'>;
export type FeeRow = Pick<MonthlyTotals, 'month' | 'fees_egp' | 'fee_count'>;

/** The month's spending rows with their category (left-to-spend budgets). */
export const fetchCategorySpend = async (month: string): Promise<CategorySpendRow[]> =>
  unwrapList(await db.from('v_spending').select('category_id,spend_amount,occurred_at').eq('month', month).limit(5000));

/** Fees of the newest 6 months that have a totals row. */
export const fetchFeeRows = async (): Promise<FeeRow[]> =>
  unwrapList(await db.from('v_monthly_totals').select('month, fees_egp, fee_count').order('month', { ascending: false }).limit(6));

/** ATM and cash-expense rows since an ISO time. */
export const fetchCashRows = async (since: string): Promise<CashTxRow[]> =>
  unwrapList(await db.from('v_transactions').select('id, kind, occurred_at, amount_egp').in('kind', ['atm', 'cash_expense']).gte('occurred_at', since));
