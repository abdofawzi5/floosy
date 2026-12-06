import { useEffect, useMemo, useState } from 'react';
import { useCategories } from '../reference/hooks';
import { useT } from '../../i18n/useT';
import { merchantsStrings } from '../../i18n/merchants';
import { useUiStore } from '../../stores/uiStore';
import { useToastStore } from '../../stores/toastStore';
import { categoryOptions, type CategoryOption } from '../../services/referenceHelpers';
import { DEFAULT_SORT, asSort, listMerchants, nameOf } from '../../services/merchantsCalc';
import { optLabel } from '../../services/textSearch';
import type { RouteParams } from '../../services/routes';
import type { Merchant } from '../../types/domain';
import { useMerchantList, useSetCategory } from './hooks';
import { useMergeFlow } from './useMergeFlow';

export const NONE = 'uncategorised';
const MAX_Q = 100;

/** Everything the Merchants page needs: the list, search and sort (kept in the hash), category change, and the dialogs' state. */
export function useMerchantsPage(params: RouteParams) {
  const t = useT(merchantsStrings);
  const lang = useUiStore((s) => s.lang);
  const list = useMerchantList();
  const categories = useCategories();
  const setCategory = useSetCategory();
  const [q, setQ] = useState((params.q ?? '').slice(0, MAX_Q));
  const [sort, setSort] = useState(asSort(params.sort));
  const [editing, setEditing] = useState<Merchant | null>(null);
  const rows = useMemo(() => list.data ?? [], [list.data]);
  const merge = useMergeFlow(rows, t, lang);

  useEffect(() => {
    const p = new URLSearchParams({ ...(sort !== DEFAULT_SORT && { sort }), ...(q.trim() && { q: q.trim() }) }).toString();
    history.replaceState(null, '', `#merchants${p ? `?${p}` : ''}`);
  }, [q, sort]);

  const optionsFor = (m: Merchant) => [
    { value: NONE, label: t('no_cat') },
    ...categoryOptions(categories.data ?? [], m.category_id).map((o: CategoryOption) => ({ value: o.value, label: optLabel(o, lang) })),
  ];

  const changeCategory = (m: Merchant, categoryId: string | null) => {
    if (!m.id || !categoryId || categoryId === m.category_id) return;
    const label = optionsFor(m).find((o) => o.value === categoryId)?.label ?? '';
    setCategory.mutate({ id: m.id, categoryId }, {
      onSuccess: () => useToastStore.getState().show(t('saved', { n: nameOf(m), c: label })),
      onError: () => useToastStore.getState().show(t('fail')),
    });
  };

  return {
    t, lang, q, setQ, sort, setSort, editing, setEditing, merge, optionsFor, changeCategory,
    shown: useMemo(() => listMerchants(rows, { q, sort }), [rows, q, sort]),
    loading: list.isPending || categories.isPending,
    failed: list.isError || categories.isError,
    retry: () => { void list.refetch(); void categories.refetch(); },
    empty: rows.length === 0,
  };
}
