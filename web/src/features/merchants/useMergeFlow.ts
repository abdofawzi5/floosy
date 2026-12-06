import { useState } from 'react';
import { useToastStore } from '../../stores/toastStore';
import { nameOf } from '../../services/merchantsCalc';
import type { Merchant } from '../../types/domain';
import { useDroppedLinks, useMergeMerchants } from './hooks';
import type { MerchantsT } from './count';
import { count } from './count';

type Step = 'closed' | 'choose' | 'confirm';
const MIN = 2; // a merge needs at least two merchants
export const MAX = 50; // the merge RPC rejects more (migration 024)
const sum = (rows: Merchant[], k: 'tx_count' | 'spent_egp') => rows.reduce((a, m) => a + Number(m[k] ?? 0), 0);
// Isolate a name so its direction does not leak into the sentence.
export const iso = (s: string) => `⁨${s}⁩`;

/** The two merge steps (choose, confirm) as UI state, plus the one RPC call after the confirm. */
export function useMergeFlow(rows: Merchant[], t: MerchantsT, lang: 'en' | 'ar') {
  const [step, setStep] = useState<Step>('closed');
  const [ids, setIds] = useState<string[]>([]);
  const [keep, setKeep] = useState('');
  const [links, setLinks] = useState(0);
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);
  const mutation = useMergeMerchants();
  const dropped = useDroppedLinks();
  const by = (id: string) => rows.find((m) => m.id === id);
  const picked = ids.map(by).filter((m): m is Merchant => m !== undefined);
  const kept = by(keep);
  const dead = picked.filter((m) => m.id !== keep);
  const txTotal = sum(picked, 'tx_count');

  const close = () => { setStep('closed'); setError(''); mutation.reset(); };
  const setIdsKeepOne = (next: string[]) => { setIds(next); if (!next.includes(keep)) setKeep(next[0] ?? ''); };

  return {
    step, picked, keep, kept, dead, links, error, txTotal, spentTotal: sum(picked, 'spent_egp'),
    busy: checking || mutation.isPending, canReview: ids.length >= MIN,
    candidates: ids.length >= MAX ? [] : rows.filter((m) => m.id !== null && !ids.includes(m.id)),
    start: (id: string) => { setIds([id]); setKeep(id); setError(''); setStep('choose'); },
    add: (id: string) => setIds([...ids, id]),
    remove: (id: string) => setIdsKeepOne(ids.filter((i) => i !== id)),
    setKeep, close, back: () => { setError(''); setStep('choose'); },
    review: async () => {
      setError(''); setChecking(true);
      try { setLinks(await dropped(keep, ids.filter((i) => i !== keep))); setStep('confirm'); }
      catch { setError(t('m_fail_chk')); }
      finally { setChecking(false); }
    },
    confirm: () => {
      if (!kept || mutation.isPending) return; // exactly one RPC per confirm
      setError('');
      mutation.mutate({ keep, merge: dead.flatMap((m) => (m.id ? [m.id] : [])) }, {
        onSuccess: (moved) => {
          const k = iso(nameOf(kept));
          close();
          const h1 = document.querySelector('h1'); // the row that opened the dialog is gone
          if (h1) { h1.tabIndex = -1; h1.focus(); }
          useToastStore.getState().show(t('m_done', { n: count(t, lang, 'mc', dead.length + 1), k, tx: count(t, lang, 'tx', moved ?? txTotal) }));
        },
        onError: () => { setStep('confirm'); setError(t('m_fail')); },
      });
    },
  };
}
