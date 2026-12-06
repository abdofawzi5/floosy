import { useQuery } from '@tanstack/react-query';
import { useCategories, useFlags, useMerchants } from '../reference/hooks';
import { fetchHistoryRows, fetchReviewCount } from '../../services/overviewData';
import { fetchSpendingRows } from '../../services/overviewChartsData';
import { detailView } from '../../services/overviewDetailView';
import { heroView } from '../../services/overviewHeroView';
import { needsView } from '../../services/overviewNeedsView';
import { merchantName } from '../../services/referenceHelpers';
import { isOn } from '../../services/flags';
import { queryKeys } from '../../services/queryKeys';
import { useUiStore } from '../../stores/uiStore';
import { useChartCurrency } from './chartHooks';
import { useForecast } from './forecastHook';

/** Hero: spent, change, left after spending, pace, forecast. `hidden` = nothing to show (the KPI row explains why). */
export function useHeroCard(month: string) {
  const f = useForecast(month);
  const c = useChartCurrency(month);
  const merchants = useMerchants();
  const hidden = (c.k === null && !c.pending) || (!f.row && !f.pending) || (!!f.row && !Number(f.row.tx_count));
  const view = f.row && c.k !== null
    ? heroView({ row: f.row, prev: f.prev, month, today: f.today, k: c.k, fc: f.fc, ren: f.ren, nameOf: (id) => merchantName(merchants.data ?? [], id) })
    : null;
  return { hidden, currency: c.cur.currency, view, pending: f.pending || c.pending, failed: f.failed || c.failed, retry: () => { f.retry(); c.retry(); } };
}

/** "Needs a look": review, rate-pending charges and (flag on) categories above usual. Optional: any failure hides it. */
export function useNeedsCard(month: string) {
  const lang = useUiStore((s) => s.lang);
  const f = useForecast(month);
  const c = useChartCurrency(month);
  const cats = useCategories();
  const flags = useFlags();
  const unusualOn = isOn(flags.data ?? {}, 'unusual_spend');
  const review = useQuery({ queryKey: queryKeys.overview.reviewCount(), queryFn: fetchReviewCount });
  const history = useQuery({ queryKey: queryKeys.overview.history(month), queryFn: () => fetchHistoryRows(month), enabled: unusualOn });
  const ready = !!f.row && !!cats.data && c.k !== null && !review.isPending && !flags.isPending && !(unusualOn && history.isPending);
  const rows = ready && f.row && cats.data && c.k !== null
    ? needsView({ review: review.data ?? 0, row: f.row, month, today: f.today, k: c.k, lang, history: unusualOn ? history.data ?? null : null, categories: cats.data })
    : [];
  return { rows, currency: c.cur.currency };
}

/** "More detail": what counts as an expense, and money moving. Own reads are the shared totals row and spending rows. */
export function useDetailCard(month: string) {
  const f = useForecast(month);
  const c = useChartCurrency(month);
  const spending = useQuery({ queryKey: queryKeys.overview.spending(month), queryFn: () => fetchSpendingRows(month) });
  const view = f.row && spending.data && c.k !== null && Number(f.row.tx_count) ? detailView(f.row, spending.data, c.k) : null;
  return { view, currency: c.cur.currency };
}
