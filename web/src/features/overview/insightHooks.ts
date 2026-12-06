import { useQuery } from '@tanstack/react-query';
import { useCategories } from '../reference/hooks';
import { fetchSpendingRows } from '../../services/overviewChartsData';
import { cashSince, cashView, heatView, leftTodayView } from '../../services/overviewInsightsView';
import { fetchCashRows, fetchCategorySpend, fetchFeeRows } from '../../services/overviewInsightsData';
import { feeMonths } from '../../services/feesCalc';
import { cairoToday } from '../../services/format';
import { queryKeys } from '../../services/queryKeys';
import { useChartCurrency } from './chartHooks';

/** "Left to spend today" has nothing to show: not the current month, or USD mode with no rate. */
export const leftTodayHidden = (month: string, c: { k: number | null; pending: boolean }): boolean => !cairoToday().startsWith(month) || (c.k === null && !c.pending);

/** Left to spend today. Current month only; own key. `hidden` = not the current month, or USD mode with no rate. */
export function useLeftTodayCard(month: string) {
  const c = useChartCurrency(month);
  const today = cairoToday();
  const q = useQuery({ queryKey: queryKeys.overview.leftToday(month), queryFn: () => fetchCategorySpend(month), enabled: today.startsWith(month) });
  const cats = useCategories();
  const hidden = leftTodayHidden(month, c);
  return {
    hidden, currency: c.cur.currency, k: c.k ?? 1,
    view: q.data && cats.data ? leftTodayView(cats.data, q.data, today) : null,
    pending: q.isPending || cats.isPending || c.pending, failed: q.isError || cats.isError || c.failed,
    retry: () => { void q.refetch(); void cats.refetch(); c.retry(); },
  };
}

/** Daily spending heatmap for the shown month; shares the spending key with the pace chart and hero. */
export function useHeatmapCard(month: string) {
  const c = useChartCurrency(month);
  const q = useQuery({ queryKey: queryKeys.overview.spending(month), queryFn: () => fetchSpendingRows(month) });
  const view = q.data && c.k !== null ? heatView(q.data, month, cairoToday(), c.k) : null;
  return {
    hidden: c.k === null && !c.pending, currency: c.cur.currency, empty: !!q.data && q.data.length === 0, view,
    pending: q.isPending || c.pending, failed: q.isError || c.failed, retry: () => { void q.refetch(); c.retry(); },
  };
}

/** Bank fees of the last 6 months (not tied to the month picker); own key. */
export function useFeesCard() {
  const q = useQuery({ queryKey: queryKeys.fees.totals(), queryFn: fetchFeeRows });
  const view = q.data ? feeMonths(q.data, cairoToday().slice(0, 7)) : null;
  return { view, empty: !!view && !view.count && !view.total, pending: q.isPending, failed: q.isError, retry: () => { void q.refetch(); } };
}

/** Cash check: ATM cash of the last 30 days not yet matched by cash expenses; own key. */
export function useCashCheckCard() {
  const today = cairoToday();
  const q = useQuery({ queryKey: queryKeys.accounts.cashCheck(today.slice(0, 7)), queryFn: () => fetchCashRows(cashSince(today)) });
  return { today, view: q.data ? cashView(q.data, today) : null, pending: q.isPending, failed: q.isError, retry: () => { void q.refetch(); } };
}
