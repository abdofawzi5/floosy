import { useEffect, useMemo, useRef, useState } from 'react';
import { reviewStrings } from '../../i18n/review';
import { useT } from '../../i18n/useT';
import { pluralForm } from '../../services/merchantsCalc';
import { RulePartialError } from '../../services/reviewData';
import { otherMatches, type ReviewRow } from '../../services/reviewCalc';
import { suggest } from '../../services/reviewSuggestCalc';
import { categoryOptions, merchantName, name } from '../../services/referenceHelpers';
import { optLabel } from '../../services/textSearch';
import { useToastStore } from '../../stores/toastStore';
import { useUiStore } from '../../stores/uiStore';
import { useCategories, useMerchants } from '../reference/hooks';
import { useAssign, useReviewItems } from './hooks';
import { useAmountSuggestions, useMissingGroups } from './missingHooks';

export type RuleInput = { pattern: string; saved: boolean };

/** Everything the Review page needs: the list, suggestions, selection, and the assign actions. */
export function useReviewPage() {
  const t = useT(reviewStrings);
  const lang = useUiStore((s) => s.lang);
  const items = useReviewItems();
  const categories = useCategories();
  const merchants = useMerchants();
  const assign = useAssign();
  const missingGroups = useMissingGroups();
  const amountSuggestions = useAmountSuggestions();
  const focusAt = useRef<number | null>(null);
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [walking, setWalking] = useState<ReviewRow[] | null>(null);
  const rows = useMemo(() => items.data ?? [], [items.data]);
  const cats = useMemo(() => categories.data ?? [], [categories.data]);
  const known = useMemo(() => merchants.data ?? [], [merchants.data]);

  const options = useMemo(() => categoryOptions(cats).map((o) => ({ value: o.value, label: optLabel(o, lang), icon: o.icon ?? undefined, color: o.colorHex ?? undefined })), [cats, lang]);
  const suggestions = useMemo(() => suggest(rows.map((r) => r.merchant_id), known, cats), [rows, known, cats]);
  const catName = (id: string) => name(cats.find((c) => c.id === id) ?? { name: id }, lang);
  const nameOf = (id: string) => merchantName(known, id);

  // After an inline Assign the row is gone: move focus to the picker of the row that took its place (the last one if it was last).
  useEffect(() => {
    const at = focusAt.current;
    focusAt.current = null;
    if (at === null) return;
    const pickers = document.querySelectorAll<HTMLElement>('[data-review-pick] input');
    pickers[Math.min(at, pickers.length - 1)]?.focus();
  }, [rows]);

  /** Assigns one or many merchants (optionally saving a rule first). Resolves with whether the rule is now saved. `focusNext`: an inline Assign, so focus moves on. */
  const run = async (ids: string[], categoryId: string, rule?: RuleInput, focusNext = false): Promise<{ ruleSaved: boolean }> => {
    if (assign.isPending) return { ruleSaved: false };
    const toast = useToastStore.getState().show;
    const c = catName(categoryId);
    const more = rule ? otherMatches(rule.pattern, rows.map((r) => r.merchant_id), ids).length : 0;
    try {
      await assign.mutateAsync({ ids, categoryId, rule });
    } catch (e) {
      const partial = e instanceof RulePartialError;
      toast(t(partial ? 'rule_partial' : 'fail'));
      return { ruleSaved: partial };
    }
    setSelected(new Set());
    if (focusNext) focusAt.current = Math.max(0, rows.findIndex((r) => r.merchant_id === ids[0]));
    const one = ids.length === 1;
    const main = rule ? (one ? t('rule_saved', { m: nameOf(ids[0] ?? ''), c }) : t('rule_saved_n', { n: ids.length, c })) : (one ? t('assigned', { m: nameOf(ids[0] ?? ''), c }) : t('assigned_n', { n: ids.length, c }));
    toast(more ? `${main} ${more === 1 ? t('other1') : t('other_n', { n: more })}` : main);
    return { ruleSaved: Boolean(rule) };
  };

  const toggle = (id: string, on: boolean) => setSelected((s) => { const n = new Set(s); if (on) n.add(id); else n.delete(id); return n; });
  const toggleAll = (on: boolean) => setSelected(on ? new Set(rows.map((r) => r.merchant_id)) : new Set());
  const count = (kind: 'mc' | 'asg', n: number) => t(`${kind}_${pluralForm(lang, n)}`, { n });

  return {
    t, lang, rows, options, suggestions, catName, nameOf, run, toggle, toggleAll, count, walking, setWalking,
    selected, clearSelection: () => setSelected(new Set()),
    // Charges of a merchant: its transactions, filtered by the merchant.
    openCharges: (id: string) => { location.hash = `#transactions?merchant=${encodeURIComponent(id)}`; },
    allClear: !rows.length && missingGroups.data?.length === 0 && amountSuggestions.data?.length === 0,
    loading: items.isPending || categories.isPending || merchants.isPending,
    failed: items.isError || categories.isError || merchants.isError,
    retry: () => { void items.refetch(); void categories.refetch(); void merchants.refetch(); },
  };
}
