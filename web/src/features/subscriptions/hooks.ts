import { useMemo } from 'react';
import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { queryKeys } from '../../services/queryKeys';
import { cairoToday } from '../../services/format';
import { matchLinks, type SubRow } from '../../services/subLinksCalc';
import { monthRate } from '../../services/referenceHelpers';
import type { RowContext } from '../../services/subRowCalc';
import {
  fetchChargeDates, fetchLatestBankSms, fetchLinkedCharges, fetchLinks, fetchMerchantMeta, fetchSubscriptions,
} from '../../services/subscriptionsData';
import { fetchRates } from '../../services/referenceData';
import { useMerchants } from '../reference/hooks';

export const useLatestBankSms = () => useQuery({ queryKey: queryKeys.ref.latestBankSms(), queryFn: fetchLatestBankSms });

export type SubData = {
  rows: SubRow[]; orphans: SubRow[]; every: SubRow[]; ctx: RowContext;
  /** merchant id -> how many links it has (for the link dialog). */
  linkCounts: ReadonlyMap<string, number>;
};
export type SubCard = { status: 'pending' } | { status: 'error'; retry: () => void } | { status: 'ready'; data: SubData };

const usdRateOf = (rates: Parameters<typeof monthRate>[0], today: string): number | null => {
  const r = Number(monthRate(rates, today.slice(0, 7))?.egp_per_usd);
  return r > 0 ? r : null;
};

/** Which optional queries a card needs. Rows always need subscriptions, links and linked charges. */
type Needs = { meta: boolean; rates: boolean };

/** The matched rows plus what a card needs to show them. Reads only the queries in `needs`, so a failing one errors only the cards that use it. TanStack dedupes the queries. */
function useCard({ meta: needMeta, rates: needRates }: Needs): SubCard {
  const subs = useQuery({ queryKey: queryKeys.subscriptions.list(), queryFn: fetchSubscriptions });
  const links = useQuery({ queryKey: queryKeys.subscriptions.links(), queryFn: fetchLinks });
  const linked = useQuery({ queryKey: queryKeys.ref.linkedCharges(), queryFn: fetchLinkedCharges });
  const merchants = useMerchants();
  const rates = useQuery({ queryKey: queryKeys.ref.rates(), queryFn: fetchRates, enabled: needRates });
  const matched = useMemo(() => (subs.data && links.data && linked.data ? matchLinks(subs.data, links.data, linked.data) : null), [subs.data, links.data, linked.data]);
  const ids = useMemo(() => (subs.data && links.data
    ? [...new Set([...subs.data.map((s) => s.merchant_id ?? s.id), ...links.data.flatMap((l) => (l.merchant_id ? [l.merchant_id] : []))])].sort()
    : []), [subs.data, links.data]);
  const meta = useQuery({ queryKey: queryKeys.subscriptions.merchants(ids), queryFn: () => fetchMerchantMeta(ids), enabled: needMeta && matched !== null });
  const all: UseQueryResult[] = [subs, links, linked, merchants, ...(needRates ? [rates] : []), ...(needMeta ? [meta] : [])];

  if (all.some((q) => q.isError)) return { status: 'error', retry: () => all.forEach((q) => q.isError && void q.refetch()) };
  if (!matched || !merchants.data || !links.data || (needRates && !rates.data) || (needMeta && !meta.data)) return { status: 'pending' };
  const today = cairoToday();
  const linkCounts = links.data.reduce((c, l) => (l.merchant_id ? c.set(l.merchant_id, (c.get(l.merchant_id) ?? 0) + 1) : c), new Map<string, number>());
  return {
    status: 'ready',
    data: {
      ...matched, every: [...matched.rows, ...matched.orphans], linkCounts,
      ctx: { merchants: merchants.data, meta: new Map((meta.data ?? []).map((m) => [m.id, m])), usdRate: rates.data ? usdRateOf(rates.data, today) : null, today },
    },
  };
}

// One hook per card, each reading only what that card shows.
/** "What you pay": totals need the USD rate, not logos. */
export const usePayCard = () => useCard({ meta: false, rates: true });
/** "Renewing soon": rows with logos; no rate shown. */
export const useSoonCard = () => useCard({ meta: true, rates: false });
/** The list, its dialogs and the watch cards: rows with logos and the "about EGP" amount. */
export const useListCard = () => useCard({ meta: true, rates: true });

/** Charge dates per subscription, for the watch cards. shortcut: keyed without the id list; a mutation invalidates subscriptions.all anyway. */
export const useChargeDates = (rows: readonly SubRow[], enabled: boolean) =>
  useQuery({ queryKey: queryKeys.subscriptions.watch(), queryFn: () => fetchChargeDates(rows), enabled });
