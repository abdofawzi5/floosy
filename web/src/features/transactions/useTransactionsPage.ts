import { useMemo, useRef, useState, useEffect } from 'react';
import { transactionStrings } from '../../i18n/transactions';
import { useT } from '../../i18n/useT';
import { cairoMonth, date, money, monthLabel, prevMonth, type Lang } from '../../services/format';
import type { ComboOption } from '../../components/Combobox';
import { accountName, name, palVar } from '../../services/referenceHelpers';
import type { PageProps } from '../../services/routes';
import {
  NO_TAG, SHOWS, activeKeys, allMonths, blankFilters, dialogCount, filtersFromParams, hashFromFilters, isFiltered, monthList, pluralKey,
  type FilterKey, type TxFilters,
} from '../../services/transactionFilters';
import { groupByDay } from '../../services/transactionRow';
import { useUiStore } from '../../stores/uiStore';
import { useCategories, useMerchants, useTags } from '../reference/hooks';
import { useAccounts, useLatestBankSms, useSpendTotal, useTransactionList } from './hooks';
import { rowView } from './rowView';

const SEARCH_DELAY_MS = 300;

/** Filters live in the hash; this only writes it. Typing replaces the entry instead of adding one per pause. */
const writeHash = (hash: string, replace: boolean) => {
  if (hash === location.hash) return;
  if (replace) location.replace(hash); else location.hash = hash;
};

/** Everything the Transactions page shows, derived from the hash params and the queries. */
export function useTransactionsPage(params: PageProps['params']) {
  const lang: Lang = useUiStore((s) => s.lang);
  const t = useT(transactionStrings);
  const current = cairoMonth(new Date());
  const f = useMemo(() => filtersFromParams(params, current), [params, current]);

  const list = useTransactionList(f);
  const spend = useSpendTotal(f);
  const cats = useCategories();
  const merchants = useMerchants();
  const tags = useTags();
  const accounts = useAccounts();
  const latest = useLatestBankSms();

  const [draft, setDraft] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const latestF = useRef(f);
  useEffect(() => { latestF.current = f; });
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const go = (next: TxFilters, replace = false) => writeHash(hashFromFilters(next, current), replace);
  const change = <K extends keyof TxFilters>(k: K, v: TxFilters[K]) => go({ ...f, [k]: v });
  const clearAll = () => { window.clearTimeout(timer.current); setDraft(null); go(blankFilters(f.month)); };
  const setSearch = (text: string) => {
    setDraft(text);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => { go({ ...latestF.current, q: text }, true); setDraft(null); }, SEARCH_DELAY_MS);
  };

  const categories = cats.data ?? [];
  const merchantRefs = merchants.data ?? [];
  const accountRows = accounts.data ?? [];
  const tagRows = tags.data ?? [];
  const ctx = { lang, categories, merchants: merchantRefs, accounts: accountRows, text: t };
  const groups = groupByDay(list.data?.rows ?? [], lang).map((g) => ({ ...g, rows: g.items.map((x) => rowView(x, ctx)) }));
  const total = list.data?.total ?? 0;
  // A failed total says so; it is never shown as 0.
  const spendPart = spend.isError ? t('spendError') : spend.data ? t('spendShown', { a: money(spend.data, 'EGP', lang) }) : '';

  const byName = (a: { name: string; name_ar: string | null }, b: { name: string; name_ar: string | null }) => name(a, lang).localeCompare(name(b, lang), lang);
  const disabledChip = (x: { disabled: boolean | null }) => (x.disabled ? t('off') : undefined);
  const options: Record<'show' | 'cat' | 'acct' | 'tag', ComboOption[]> = {
    show: SHOWS.map((s) => ({ value: s, label: t(s) })),
    cat: [{ value: '', label: t('allCats') }, ...[...categories].sort(byName).map((c) => ({ value: c.id, label: name(c, lang), icon: c.icon ?? undefined, color: palVar(c.color, c.color_hex), chip: disabledChip(c) }))],
    acct: [{ value: '', label: t('allAcc') }, ...accountRows.map((a) => ({ value: a.id, label: accountName(a, accountRows, lang) }))],
    tag: [{ value: '', label: t('allTags') }, { value: NO_TAG, label: t('noTag') }, ...[...tagRows].sort(byName).map((g) => ({ value: g.id, label: name(g, lang), color: palVar(g.color, g.color_hex), chip: disabledChip(g) }))],
  };

  const valueText = (k: FilterKey): string => {
    if (k === 'show') return t(f.show);
    if (k === 'cat') return name(categories.find((c) => c.id === f.cat) ?? { name: f.cat, name_ar: null }, lang);
    if (k === 'tag') return f.tag === NO_TAG ? t('noTag') : name(tagRows.find((g) => g.id === f.tag) ?? { name: f.tag, name_ar: null }, lang);
    if (k === 'acct') return accountName(f.acct, accountRows, lang);
    if (k === 'merchant') return merchantRefs.find((m) => m.id === f.merchant)?.display_name?.trim() || f.merchant;
    return f.q.trim();
  };
  const chips = activeKeys(f).map((k) => ({
    key: k, bare: k === 'merchant' || k === 'acct', label: k === 'merchant' || k === 'acct' ? valueText(k) : `${t(k === 'q' ? 'searchLabel' : k)}: ${valueText(k)}`,
    removeLabel: t('removeFilter', { m: valueText(k) }), remove: () => (k === 'q' ? setSearch('') : change(k, k === 'show' ? 'all' : '')),
  }));

  const hiddenList = f.show === 'hidden';
  const all = allMonths(f);
  const toAcct = !f.merchant && Boolean(f.acct);
  const latestDay = latest.data;

  return {
    t, lang, f, rows: groups, total, hiddenList, all,
    list: { isPending: list.isPending, isError: list.isError, hasNext: list.hasNextPage, fetchingNext: list.isFetchingNextPage, loadMore: () => void list.fetchNextPage(), retry: () => void list.refetch(), count: list.data?.rows.length ?? 0 },
    emptyKind: hiddenList ? 'hidden' : isFiltered(f) ? 'none' : 'month',
    months: monthList(current, f.month, prevMonth), monthName: monthLabel(f.month, lang),
    setMonth: (m: string) => change('month', m),
    search: draft ?? f.q, setSearch, chips, clearAll, filterCount: dialogCount(f), options, change,
    latest: latestDay ? t('latest', { d: date(latestDay, lang) }) : undefined,
    status: `${t('nShown', { n: total })}${spendPart ? ` · ${spendPart}` : ''}`,
    allSummary: `${t(`sum_${pluralKey(total, lang)}`, { n: total })}${spendPart ? ` · ${spendPart}` : ''}`,
    backHref: toAcct ? '#accounts' : '#merchants', backLabel: t(toAcct ? 'backAccounts' : 'backMerchants'), allNote: t(toAcct ? 'allMonthsAcct' : 'allMonths'),
  };
}
