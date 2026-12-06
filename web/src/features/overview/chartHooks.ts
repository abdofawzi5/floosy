import { useQuery } from '@tanstack/react-query';
import { useCategories, useRates, useSettings, useTags } from '../reference/hooks';
import { fetchCategorySummary, fetchSpendingRows, fetchTagRows } from '../../services/overviewChartsData';
import { fetchMonthlyTotals } from '../../services/overviewData';
import { categoryItems, shareView, tagItems } from '../../services/overviewCategoryView';
import { monthsView, paceView } from '../../services/overviewTrendView';
import { currencyView } from '../../services/overviewKpiView';
import { cairoToday } from '../../services/format';
import { queryKeys } from '../../services/queryKeys';
import { useUiStore } from '../../stores/uiStore';
import { useForecast } from './forecastHook';

/** Shown currency and the EGP multiplier. `k` is null in USD mode with no rate: the charts then stay hidden (the KPI row explains). */
export function useChartCurrency(month: string) {
  const settings = useSettings();
  const rates = useRates();
  const cur = currencyView(settings.data?.default_currency, rates.data ?? [], month);
  return {
    cur, rates: rates.data ?? [],
    k: cur.usd ? (cur.rate ? 1 / cur.rate : null) : 1,
    pending: settings.isPending || rates.isPending,
    failed: settings.isError || rates.isError,
    retry: () => { void settings.refetch(); void rates.refetch(); },
  };
}

/** Pace chart: cumulative spending by day. Own key; refetches only when the month changes. */
export function usePaceCard(month: string) {
  const c = useChartCurrency(month);
  const q = useQuery({ queryKey: queryKeys.overview.spending(month), queryFn: () => fetchSpendingRows(month) });
  const f = useForecast(month); // the same month-end figure as the hero; without it the plain pace line
  const view = q.data && c.k !== null ? paceView(q.data, month, cairoToday(), c.k, f.fc?.value ?? null) : null;
  return { currency: c.cur.currency, view, hidden: c.k === null && !c.pending, pending: q.isPending || c.pending || f.pending, failed: q.isError || c.failed, retry: () => { void q.refetch(); c.retry(); } };
}

/** Last 6 months chart. */
export function useSixMonthCard(month: string) {
  const c = useChartCurrency(month);
  const q = useQuery({ queryKey: queryKeys.overview.trend(), queryFn: fetchMonthlyTotals });
  const view = q.data ? monthsView(q.data, month, c.cur.usd, c.rates) : null;
  return { currency: c.cur.currency, view, pending: q.isPending || c.pending, failed: q.isError || c.failed, retry: () => { void q.refetch(); c.retry(); } };
}

/** Category list and share chart: one query, two views. */
export function useCategoryCard(month: string) {
  const lang = useUiStore((s) => s.lang);
  const c = useChartCurrency(month);
  const summary = useQuery({ queryKey: queryKeys.overview.categoryChart(month), queryFn: () => fetchCategorySummary(month) });
  const cats = useCategories();
  const items = summary.data && cats.data && c.k !== null ? categoryItems(summary.data, cats.data, lang, c.k) : null;
  return {
    currency: c.cur.currency, items, share: items ? shareView(items, lang) : null, hidden: c.k === null && !c.pending,
    pending: summary.isPending || cats.isPending || c.pending, failed: summary.isError || cats.isError || c.failed,
    retry: () => { void summary.refetch(); void cats.refetch(); c.retry(); },
  };
}

/** Tag list. Optional: a failure hides the card (the old screen did the same). */
export function useTagCard(month: string) {
  const lang = useUiStore((s) => s.lang);
  const c = useChartCurrency(month);
  const rows = useQuery({ queryKey: queryKeys.overview.tagChart(month), queryFn: () => fetchTagRows(month) });
  const cats = useCategories();
  const tags = useTags();
  const items = rows.data && cats.data && tags.data && c.k !== null ? tagItems(rows.data, cats.data, tags.data, lang, c.k) : null;
  return { currency: c.cur.currency, items, hidden: rows.isError || (c.k === null && !c.pending), pending: rows.isPending || cats.isPending || tags.isPending || c.pending };
}
