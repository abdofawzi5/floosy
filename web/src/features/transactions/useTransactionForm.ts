import { useState } from 'react';
import { txFormStrings } from '../../i18n/txForm';
import { useT } from '../../i18n/useT';
import { cairoToday, money } from '../../services/format';
import {
  curCode, initialForm, insertRecord, isKind, isSpend, categoryChoices, pickAccount, pickKind, updateRecord, validateForm,
  type FormErrors, type FormState, type PairNote, type Prefill, type TxFormRow,
} from '../../services/txFormCalc';
import { TagsNotSaved } from '../../services/txFormData';
import { useToastStore } from '../../stores/toastStore';
import type { Category } from '../../types/domain';
import { useDeleteTransaction, useRestoreTransaction } from './detailHooks';
import { useHideTx, useSaveTxForm } from './formHooks';

export type FormMode = 'form' | 'delete' | 'hide' | 'rename';
const toast = (text: string, action?: { label: string; onClick: () => void }) => useToastStore.getState().show(text, action);
const NO_TAGS: ReadonlySet<string> = new Set();

/** State and actions of the add/edit transaction dialog. `row` is null for a new row. */
export function useTransactionForm({ row, prefill, cats, lang, onClose }: {
  row: TxFormRow | null; prefill: { amount: string; day: string } | null; cats: readonly Category[]; lang: 'en' | 'ar'; onClose: () => void;
}) {
  const t = useT(txFormStrings);
  const today = cairoToday();
  const bank = row?.source === 'sms';
  const [f, setF] = useState<FormState>(() => initialForm(row, prefill && ({ ...prefill, what: t('cash_what') } satisfies Prefill), today));
  const [submitted, setSubmitted] = useState(false);
  const [note, setNote] = useState<PairNote>('');
  const [error, setError] = useState('');
  const [mode, setMode] = useState<FormMode>('form');
  // Set when the row was saved but its tags were not: the form then only saves the tags.
  const [retry, setRetry] = useState<{ rowId: string; have: ReadonlySet<string> } | null>(null);
  const save = useSaveTxForm();
  const hide = useHideTx();
  const del = useDeleteTransaction();
  const restore = useRestoreTransaction();

  // The category kept for the current kind (a spending kind needs a spending category).
  const spend = isSpend(f.kind, bank);
  const cat = categoryChoices(cats, spend, bank, f.cat, row?.category_override ?? null);
  const eff: FormState = { ...f, cat: cat.value };
  const errors: FormErrors = submitted ? validateForm(eff, bank, today) : {};
  const busy = save.isPending || hide.isPending || del.isPending;

  const patch = (p: Partial<FormState>) => setF((s) => ({ ...s, ...p }));
  const setKind = (k: string) => { const r = pickKind(eff, k); setF(r.next); setNote(r.note); };
  const setAcct = (a: string) => { const r = pickAccount(eff, a); setF(r.next); setNote(r.note); };

  const label = (kind: string) => (isKind(kind) ? t(`k_${kind}`) : kind);
  const finish = (text: string, action?: { label: string; onClick: () => void }) => { onClose(); toast(text, action); };

  const submit = async () => {
    setError('');
    if (retry) {
      try {
        await save.mutateAsync({ id: retry.rowId, insert: null, update: {}, have: retry.have, want: eff.tags });
        finish(t('tags_saved'));
      } catch (e) {
        if (e instanceof TagsNotSaved) setRetry({ rowId: e.rowId, have: e.have });
        setError(t('tag_fail'));
      }
      return;
    }
    setSubmitted(true);
    const bad = Object.keys(validateForm(eff, bank, today))[0];
    if (bad) { document.getElementById(`tf-${bad}`)?.focus(); return; }
    const c = curCode(eff);
    try {
      await save.mutateAsync({
        id: row?.id ?? null, insert: row ? null : insertRecord(eff), update: row ? updateRecord(eff, row) : {},
        have: new Set(row?.tag_ids ?? NO_TAGS), want: eff.tags,
      });
      const pending = c !== 'EGP' && eff.rate.trim() === '';
      finish(row ? t('updated') : t(pending ? 'added_p' : 'added', { t: label(eff.kind), a: money(Number(eff.amount.replace(/,/g, '')), c, lang) }));
    } catch (e) {
      if (e instanceof TagsNotSaved) { setRetry({ rowId: e.rowId, have: e.have }); setError(t('tag_fail')); } else setError(t('fail'));
    }
  };

  const hideRow = async (hidden: boolean) => {
    if (!row) return;
    try { await hide.mutateAsync({ id: row.id, hidden }); finish(t(hidden ? 'hidden_t' : 'unhidden')); }
    catch { setError(t(hidden ? 'fail_hide' : 'fail_unhide')); setMode('form'); }
  };

  const deleteRow = async () => {
    if (!row) return;
    try {
      const gone = await del.mutateAsync(row.id);
      const undo = gone.rec ? { label: t('undo'), onClick: () => restore.mutate(gone, { onSuccess: () => toast(t('restored')), onError: () => toast(t('restore_fail')) }) } : undefined;
      finish(t('deleted', { t: label(row.kind), a: money(Number(row.amount), row.currency, lang) }), undo);
    } catch { setError(t('fail_del')); setMode('form'); }
  };

  return { f: eff, patch, setKind, setAcct, bank, spend, cat, errors, note, error, busy, mode, setMode, retry, submit, hideRow, deleteRow, today };
}
