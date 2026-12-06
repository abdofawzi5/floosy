import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useRates, useSettings } from '../reference/hooks';
import { fetchKpiRows, fetchLatestBankSms, fetchMonthlyTotals } from '../../services/overviewData';
import { currencyView, kpiView, pickMonth } from '../../services/overviewKpiView';
import { cairoToday } from '../../services/format';
import { queryKeys } from '../../services/queryKeys';
import { useUiStore } from '../../stores/uiStore';
import type { RouteParams } from '../../services/routes';

/** Months with data, the shown month (kept in uiStore; `?month=` in the URL wins) and the latest-SMS cue. */
export function useOverviewHeader(params: RouteParams) {
  const totals = useQuery({ queryKey: queryKeys.overview.totals(), queryFn: fetchMonthlyTotals });
  const latest = useQuery({ queryKey: queryKeys.ref.latestBankSms(), queryFn: fetchLatestBankSms }).data ?? null;
  const stored = useUiStore((s) => s.month);
  const setMonth = useUiStore((s) => s.setMonth);
  const months = (totals.data ?? []).flatMap((r) => (r.month ? [r.month] : []));
  const month = pickMonth(months, undefined, stored);
  // The URL month applies when the route or data changes, not on every pick, so the picker stays free.
  const asked = params.month && months.includes(params.month) ? params.month : month;
  useEffect(() => { setMonth(asked); }, [asked, setMonth]);
  return { totals, months, month, setMonth, latest };
}

/** The four KPI cards' data for one month, in the shown currency. Only this key refetches when the month changes. */
export function useKpiCards(month: string) {
  const kpis = useQuery({ queryKey: queryKeys.overview.kpis(month), queryFn: () => fetchKpiRows(month) });
  const settings = useSettings();
  const rates = useRates();
  const cur = currencyView(settings.data?.default_currency, rates.data ?? [], month);
  const pending = kpis.isPending || settings.isPending || rates.isPending;
  const failed = kpis.isError || settings.isError || rates.isError;
  const row = kpis.data?.row ?? null;
  return {
    pending, failed, cur,
    empty: !!kpis.data && !Number(row?.tx_count),
    view: kpis.data ? kpiView(row, kpis.data.prev, month, cairoToday(), cur) : null,
    retry: () => { void kpis.refetch(); void settings.refetch(); void rates.refetch(); },
  };
}
