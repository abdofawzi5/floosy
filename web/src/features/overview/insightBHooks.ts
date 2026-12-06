import { useQuery } from '@tanstack/react-query';
import { useCategories, useFlags, useRates } from '../reference/hooks';
import { weekWindow } from '../../services/checkinCalc';
import { fetchRegret } from '../../services/checkinService';
import { loadProgress } from '../../services/checkinProgress';
import { cairoToday } from '../../services/format';
import { fetchLetters, fetchPromptRows, fetchUsdTotals } from '../../services/overviewInsightsBData';
import { letterMonths, letterView, promptView, shownInsights, usdRows } from '../../services/overviewInsightsBView';
import { queryKeys } from '../../services/queryKeys';
import { useUiStore } from '../../stores/uiStore';
import { useChartCurrency } from './chartHooks';
import { leftTodayHidden } from './insightHooks';

/** Which flagged cards fit on the page (the old two-card cap, over cards A and B). */
export function useShownInsights(month: string) {
  const { data: flags = {} } = useFlags();
  const c = useChartCurrency(month);
  return shownInsights(flags, leftTodayHidden(month, c));
}

/** Spending marked not worth it in the shown month; own key, under the one a rating invalidates. */
export function useRegretCard(month: string) {
  const q = useQuery({ queryKey: queryKeys.overview.regretMonth(month), queryFn: () => fetchRegret(month) });
  const cats = useCategories();
  return { rows: q.data, categories: cats.data ?? [], pending: q.isPending || cats.isPending, failed: q.isError || cats.isError, retry: () => { void q.refetch(); void cats.refetch(); } };
}

/** The stored letter of one picked month; own key. */
export function useLetterCard(month: string, picked: string) {
  const lang = useUiStore((s) => s.lang);
  const now = cairoToday().slice(0, 7);
  const months = letterMonths(now);
  const shown = months.includes(picked) ? picked : months.includes(month) ? month : now;
  const q = useQuery({ queryKey: queryKeys.overview.letter(shown), queryFn: () => fetchLetters(shown) });
  return { months, shown, view: q.data ? letterView(q.data, lang, shown, now) : null, pending: q.isPending, failed: q.isError, retry: () => { void q.refetch(); } };
}

/** Last 4 months at each month's rate; own key. */
export function useUsdCard() {
  const q = useQuery({ queryKey: queryKeys.usd.totals(), queryFn: fetchUsdTotals });
  const rates = useRates();
  return { rows: q.data && rates.data ? usdRows(q.data, rates.data) : null, empty: !!q.data && q.data.length === 0, pending: q.isPending || rates.isPending, failed: q.isError || rates.isError, retry: () => { void q.refetch(); void rates.refetch(); } };
}

/** The weekly check-in prompt; own key (the check-in's Finish refreshes it). */
export function useCheckinPrompt() {
  const w = weekWindow(cairoToday());
  const q = useQuery({ queryKey: queryKeys.checkin.prompt(w.start), queryFn: () => fetchPromptRows(w) });
  const answered = Object.keys(loadProgress(localStorage, w.start)).length; // same per-device key the check-in page writes
  return { w, view: q.data ? promptView(q.data.count, q.data.done, w, answered) : null, pending: q.isPending, failed: q.isError, retry: () => { void q.refetch(); } };
}
