import { useQuery } from '@tanstack/react-query';
import { useRates } from '../reference/hooks';
import { fetchKpiRows } from '../../services/overviewData';
import { forecastFor } from '../../services/overviewForecast';
import { fetchLinkedCharges, fetchLinks, fetchSubscriptions } from '../../services/subscriptionsData';
import { cairoToday } from '../../services/format';
import { queryKeys } from '../../services/queryKeys';

/**
 * The month's totals row plus the one month-end forecast the hero and the pace chart share.
 * Renewals are optional: if they fail to load, the forecast just leaves them out (as the old screen did).
 */
export function useForecast(month: string) {
  const today = cairoToday(), current = today.startsWith(month);
  const kpis = useQuery({ queryKey: queryKeys.overview.kpis(month), queryFn: () => fetchKpiRows(month) });
  const rates = useRates();
  const subs = useQuery({ queryKey: queryKeys.subscriptions.list(), queryFn: fetchSubscriptions, enabled: current });
  const links = useQuery({ queryKey: queryKeys.subscriptions.links(), queryFn: fetchLinks, enabled: current });
  const linked = useQuery({ queryKey: queryKeys.ref.linkedCharges(), queryFn: fetchLinkedCharges, enabled: current });
  const f = kpis.data && rates.data
    ? forecastFor({ row: kpis.data.row, prev: kpis.data.prev, month, today, rates: rates.data, subs: subs.data ?? [], links: links.data ?? [], linked: linked.data ?? [] })
    : null;
  return {
    row: kpis.data?.row ?? null, prev: kpis.data?.prev ?? null, today, fc: f?.fc ?? null, ren: f?.ren ?? null,
    pending: kpis.isPending || rates.isPending || (current && (subs.isPending || links.isPending || linked.isPending)),
    failed: kpis.isError || rates.isError,
    retry: () => { void kpis.refetch(); void rates.refetch(); },
  };
}
