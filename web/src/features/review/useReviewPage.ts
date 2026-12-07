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
import { useAssign, useReviewItems, useUnreviewed } from './hooks';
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
  const unreviewed = useUnreviewed();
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

  const ids = useMemo(() => rows.map((r) => r.merchant_id), [rows]);
  // Only rows still in the list count as selected.
  const live = useMemo(() => new Set([...selected].filter((id) => ids.includes(id))), [selected, ids]);

  const focusPicker = (at: number) => {
    const pickers = document.querySelectorAll<HTMLElement>('[data-review-pick] input');
    pickers[Math.min(at, pickers.length - 1)]?.focus();
  };
  // After an Assign the row (or the bulk bar) is gone: focus the picker of the row that took its place (the last one if it was last).
  useEffect(() => {
    const at = focusAt.current;
    focusAt.current = null;
    if (at !== null) focusPicker(at);
  }, [rows]);
  // After the one-by-one walk closes, the dialog's own focus return can fail (its button is gone): fall back to the first picker.
  const wasWalking = useRef(false);
  useEffect(() => {
    if (walking === null && wasWalking.current && (!document.activeElement || document.activeElement === document.body)) focusPicker(0);
    wasWalking.current = walking !== null;
  }, [walking]);

  /** Assigns one or many merchants (optionally saving a rule first). Resolves with `ok` (the merchants were assigned) and whether the rule is now saved. `focus`: where focus goes once the rows leave: 'row' = the row's place (inline Assign), 'first' = the first row (bulk). */
  const run = async (target: string[], categoryId: string, rule?: RuleInput, focus?: 'row' | 'first'): Promise<{ ok: boolean; ruleSaved: boolean }> => {
    if (assign.isPending) return { ok: false, ruleSaved: false };
    const toast = useToastStore.getState().show;
    const c = catName(categoryId);
    const more = rule ? otherMatches(rule.pattern, ids, target).length : 0;
    // Set before awaiting so the refetch render cannot land first.
    if (focus) focusAt.current = focus === 'first' ? 0 : Math.max(0, ids.indexOf(target[0] ?? ''));
    try {
      await assign.mutateAsync({ ids: target, categoryId, rule });
    } catch (e) {
      focusAt.current = null;
      const partial = e instanceof RulePartialError;
      toast(t(partial ? 'rule_partial' : 'fail'));
      return { ok: false, ruleSaved: partial };
    }
    setSelected(new Set());
    const one = target.length === 1;
    const main = rule ? (one ? t('rule_saved', { m: nameOf(target[0] ?? ''), c }) : t('rule_saved_n', { n: target.length, c })) : (one ? t('assigned', { m: nameOf(target[0] ?? ''), c }) : t('assigned_n', { n: target.length, c }));
    toast(more ? `${main} ${more === 1 ? t('other1') : t('other_n', { n: more })}` : main);
    return { ok: true, ruleSaved: Boolean(rule) };
  };

  const toggle = (id: string, on: boolean) => setSelected((s) => { const n = new Set(s); if (on) n.add(id); else n.delete(id); return n; });
  const toggleAll = (on: boolean) => setSelected(on ? new Set(ids) : new Set());
  const count = (kind: 'mc' | 'asg', n: number) => t(`${kind}_${pluralForm(lang, n)}`, { n });

  return {
    t, lang, rows, options, suggestions, catName, nameOf, run, toggle, toggleAll, count, walking, setWalking,
    ids, selected: live, pending: assign.isPending, clearSelection: () => setSelected(new Set()),
    // Charges of a merchant: its transactions, filtered by the merchant.
    openCharges: (id: string) => { location.hash = `#transactions?merchant=${encodeURIComponent(id)}`; },
    allClear: !rows.length && missingGroups.data?.length === 0 && amountSuggestions.data?.length === 0 && unreviewed.data?.rows.length === 0,
    loading: items.isPending || categories.isPending || merchants.isPending,
    failed: items.isError || categories.isError || merchants.isError,
    retry: () => { void items.refetch(); void categories.refetch(); void merchants.refetch(); },
  };
}
