import { useCallback, useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '../../services/queryKeys';
import { fetchReportAccounts, fetchReportDayRows, fetchReportRows } from '../../services/reportData';
import { rangeIssue } from '../../services/dateRangeIssue';
import { reportHash, type ReportState } from '../../services/reportParams';
import type { ReportRefs } from '../../services/reportView';
import { defaultCurrency } from '../../services/referenceHelpers';
import { useCategories, useMerchants, useRates, useSettings, useTags } from '../reference/hooks';

/** Rows of the months the range touches. One card key; every card on the page is computed from it. */
export const useReportRows = (from: string, to: string) => {
  const [a, b] = [from.slice(0, 7), to.slice(0, 7)];
  return useQuery({ queryKey: queryKeys.report.rows(a, b), queryFn: () => fetchReportRows(a, b) });
};

/** Every row (spending or not) of a one-day range's month; idle for longer ranges. */
export const useReportDayRows = (from: string, to: string) =>
  useQuery({ queryKey: queryKeys.report.dayRows(from.slice(0, 7)), queryFn: () => fetchReportDayRows(from.slice(0, 7)), enabled: from === to });

/** Everything the Report reads besides its rows: the shared reference queries plus account names. */
export function useReportRefs() {
  const q = {
    categories: useCategories(), tags: useTags(), merchants: useMerchants(), rates: useRates(), settings: useSettings(),
    accounts: useQuery({ queryKey: queryKeys.report.accounts(), queryFn: fetchReportAccounts }),
  };
  const all = Object.values(q);
  const refs: ReportRefs | null = q.categories.data && q.tags.data && q.merchants.data && q.rates.data && q.accounts.data && !q.settings.isPending
    ? { categories: q.categories.data, tags: q.tags.data, merchants: q.merchants.data, rates: q.rates.data, accounts: q.accounts.data } : null;
  return {
    refs, usd: defaultCurrency(q.settings.data) === 'USD', error: all.some((x) => x.isError),
    retry: () => all.filter((x) => x.isError).forEach((x) => void x.refetch()),
  };
}

/** The applied filters (last valid range + id lists, mirrored to the hash) and the raw date inputs. */
export function useReportFilters(initial: ReportState) {
  const [first] = useState(initial);
  const [applied, setApplied] = useState(first);
  const [input, setInput] = useState({ from: first.from, to: first.to });
  const write = useCallback((s: ReportState) => { setApplied(s); history.replaceState(history.state, '', reportHash(s)); }, []);
  useEffect(() => { history.replaceState(history.state, '', reportHash(first)); }, [first]);
  return {
    applied, input, issue: rangeIssue(input.from, input.to),
    setRange: (r: { from: string; to: string }) => { setInput(r); if (rangeIssue(r.from, r.to) === '') write({ ...applied, ...r }); },
    setList: (key: 'cat' | 'tag' | 'merchant', v: string[]) => write({ ...applied, [key]: v }),
    clear: () => write({ ...applied, cat: [], tag: [], merchant: [] }),
  };
}
