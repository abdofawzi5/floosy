import { useEffect, useRef, useState } from 'react';
import { reviewStrings } from '../../i18n/review';
import { useT } from '../../i18n/useT';
import { cairoMonth, money, monthLabel } from '../../services/format';
import { fetchAutoChargeIds } from '../../services/reviewFixData';
import { merchantName } from '../../services/referenceHelpers';
import { askView, checkDomain, checkRate, counted, itemRows, type AskView, type Ctx } from '../../services/reviewMissingView';
import type { ReviewGroup } from '../../services/reviewMissingData';
import type { AmountSuggestion } from '../../services/subAmountSuggestCalc';
import { useToastStore } from '../../stores/toastStore';
import { useUiStore } from '../../stores/uiStore';
import { useSetNotSubscription } from '../merchants/hooks';
import { useMerchants } from '../reference/hooks';
import { useSubDialogs } from '../subscriptions/dialogs';
import { iso, type PickProps } from '../subscriptions/SubLinkDialog';
import { useAmountSuggestions, useMissingGroups, usePatchLink, useRelink, useSaveUsdRate } from './missingHooks';

/** "Ask one by one" over a snapshot of a group, taken when the walk started so the questions do not shift while items leave. */
type Walk = { group: ReviewGroup; k: number };
/** The charges an existing app takes over when picked (D: the merchant's automatic, unlinked ones; H: the suggestion's). */
type Takeover = { ids: string[]; merchant: string; from?: string };

/** Everything the "what's missing" cards need: both queries, the one-by-one walk, the "Not this" question, the link and charges dialogs. */
export function useMissing() {
  const t = useT(reviewStrings);
  const lang = useUiStore((s) => s.lang);
  const merchants = useMerchants().data ?? [];
  const groups = useMissingGroups();
  const suggestions = useAmountSuggestions();
  const patch = usePatchLink();
  const saveRate = useSaveUsdRate();
  const relink = useRelink();
  const setNotSub = useSetNotSubscription();
  const dialogs = useSubDialogs();
  const [walk, setWalk] = useState<Walk | null>(null);
  const [notThis, setNotThis] = useState<AmountSuggestion | null>(null);
  const [creating, setCreating] = useState<AmountSuggestion | null>(null);
  const [skipping, setSkipping] = useState<{ walk: Walk; mid: string } | null>(null);
  const [dTake, setDTake] = useState<Takeover | null>(null);
  const refocus = useRef<(() => void) | null>(null);
  const toast = useToastStore.getState().show;
  const ctx: Ctx = { t, lang, merchants };

  // After a write the list refreshes; once it has, move focus to where the finished item used to be (the old behaviour).
  useEffect(() => {
    const move = refocus.current;
    refocus.current = null;
    move?.();
  }, [groups.data, suggestions.data]);
  const focusFirst = (selector: string) => () => (document.querySelector<HTMLElement>(`[data-review-missing] ${selector}`) ?? document.querySelector<HTMLElement>('h1'))?.focus();

  const closeWalk = () => setWalk(null);
  const advance = (w: Walk) => {
    if (w.k + 1 < w.group.items.length) return setWalk({ ...w, k: w.k + 1 });
    refocus.current = focusFirst('[data-case]');
    setWalk(null);
  };

  /** Saves the answer of the current item. Returns an error text to show, or '' (then the walk moves on). */
  const save = async (w: Walk, value: string): Promise<string> => {
    const g = w.group;
    try {
      switch (g.case) {
        case 'B': {
          const d = checkDomain(value, t), link = g.items[w.k]?.link;
          if ('error' in d) return d.error;
          if (link) await patch.mutateAsync({ id: link.id, patch: { app_domain: d.value } });
          break;
        }
        case 'D': {
          const row = g.items[w.k]?.row;
          if (!row) return '';
          const mid = row.merchant_id ?? row.id;
          setDTake({ ids: await fetchAutoChargeIds(mid), merchant: merchantName(merchants, mid) });
          setWalk(null); // "Yes" hands over to the link dialog; the walk stops there
          dialogs.api.open({ kind: 'link', rowId: row.id });
          return '';
        }
        case 'E': {
          const i = g.items[w.k];
          if (i?.link) await patch.mutateAsync({ id: i.link.id, patch: { amount: Number(i.row.amount) } });
          break;
        }
        case 'F': {
          const link = g.items[w.k]?.link;
          if (!value) return t('pick_cyc');
          if (link) await patch.mutateAsync({ id: link.id, patch: { cycle: value } });
          break;
        }
        case 'G': {
          const r = checkRate(value, t), month = g.items[w.k]?.month;
          if ('error' in r) return r.error;
          if (month) await saveRate.mutateAsync({ month, rate: r.value });
          break;
        }
      }
    } catch {
      return t('fail');
    }
    toast(w.k + 1 === g.items.length ? t('done') : t('saved'));
    advance(w);
    return '';
  };

  /** Skip: the next question. On D with a merchant it first asks to mark the merchant as not a subscription. */
  const skip = (w: Walk) => {
    const mid = w.group.case === 'D' ? w.group.items[w.k]?.row?.merchant_id : null;
    if (mid) setSkipping({ walk: w, mid });
    else advance(w);
  };
  const confirmSkip = async () => {
    if (!skipping) return;
    try {
      await setNotSub.mutateAsync({ id: skipping.mid, value: true });
    } catch {
      return toast(t('fail'));
    }
    const w = skipping.walk;
    setSkipping(null);
    toast(w.k + 1 === w.group.items.length ? t('done') : t('saved'));
    advance(w);
  };

  const confirm = async (s: AmountSuggestion, k: number) => {
    let n: number;
    try {
      n = await relink.mutateAsync({ ids: s.txIds, linkId: s.link.id });
    } catch {
      return toast(t('fail'));
    }
    if (n === 0) return toast(t('relink_none'));
    refocus.current = focusFirst(`[data-suggest-yes="${Math.min(k, (suggestions.data?.length ?? 1) - 2)}"]`);
    toast(counted(ctx, 't_confirm', s.count, { app: s.link.name }));
  };

  const notThisView = (s: AmountSuggestion): AskView => ({
    question: t('fq'), hint: t('fq_h', { n: s.count, a: money(s.link.amount, s.link.currency, lang), app: s.link.name }), progress: '', control: 'choice',
    label: t('a_lbl'), saveLabel: t('cont'),
    options: [{ value: 'new', label: t('a_new') }, { value: 'norm', label: t('a_norm') }],
  });
  const answerNotThis = async (s: AmountSuggestion, value: string): Promise<string> => {
    if (!value) return t('pick');
    if (value === 'norm') {
      let n: number;
      try {
        n = await relink.mutateAsync({ ids: s.txIds, linkId: null });
      } catch {
        return t('fail');
      }
      toast(n === 0 ? t('relink_none') : counted(ctx, 't_norm', s.count));
    } else if (s.link.merchant_id) {
      setCreating(s);
      dialogs.api.open({ kind: 'link', rowId: null, fromTxn: { merchantId: s.link.merchant_id, currency: s.link.currency, amount: s.link.amount } });
    }
    setNotThis(null);
    return '';
  };
  const takeover: Takeover | null = creating ? { ids: creating.txIds, merchant: merchantName(merchants, creating.link.merchant_id), from: creating.link.name } : dTake;
  // The new subscription is saved (or an existing app picked): link the charges to it.
  const finish = async (linkId: number, name: string, text: 't_new' | 't_confirm', failText: 't_half' | 'fail') => {
    const ids = takeover?.ids;
    dialogs.close();
    setCreating(null);
    setDTake(null);
    if (!ids) return;
    try {
      const n = await relink.mutateAsync({ ids, linkId });
      toast(n === 0 ? t('relink_none') : counted(ctx, text, ids.length, { app: name }));
    } catch {
      toast(t(failText));
    }
  };
  /** The link dialog was dismissed without a pick: forget the takeover so it cannot leak into the next dialog. */
  const closeLink = () => {
    dialogs.close();
    setCreating(null);
    setDTake(null);
  };
  const created = (linkId: number, name: string) => finish(linkId, name, 't_new', 't_half');
  const picked = (linkId: number, name: string) => finish(linkId, name, 't_confirm', 'fail');
  /** What the link dialog needs to offer the saved apps: where picking goes, who to leave out, and what it will do. */
  const pick: PickProps | undefined = !takeover ? undefined : {
    onPick: (id, name) => void picked(id, name), excludeLinkId: creating?.link.id,
    pickText: {
      title: creating ? t('pk_title') : undefined, warn: true, disabled: takeover.ids.length === 0,
      primary: (app) => counted(ctx, 'pk_p', takeover.ids.length, { app }),
      notice: (app) => counted(ctx, creating ? 'pk_h' : 'pk_d', takeover.ids.length, { app, m: iso(takeover.merchant), cur: iso(takeover.from ?? '') }),
    },
  };

  /** "3 charges of EGP 99.00, Jan 2026 to Mar 2026". */
  const detail = (s: AmountSuggestion) => counted(ctx, 'd', s.count, { a: money(s.link.amount, s.link.currency, lang), first: monthLabel(cairoMonth(s.first), lang), last: monthLabel(cairoMonth(s.last), lang) });

  return {
    t, lang, ctx, groups, suggestions, walk, dialogs, notThis, busy: relink.isPending,
    rows: (g: ReviewGroup) => itemRows(g, ctx),
    startWalk: (group: ReviewGroup, k: number) => setWalk({ group, k }),
    closeWalk, save, skip, skipping: skipping ? merchantName(merchants, skipping.mid) : null, skipBusy: setNotSub.isPending, confirmSkip, cancelSkip: () => setSkipping(null), askView: (w: Walk): AskView => askView(w.group, w.k, ctx),
    confirm, setNotThis, notThisView, answerNotThis, created, pick, detail, closeLink,
    openCharges: (rowId: string) => dialogs.api.open({ kind: 'charges', rowId }),
    openLinkCharges: (linkId: number) => dialogs.api.open({ kind: 'charges', linkId }),
  };
}
