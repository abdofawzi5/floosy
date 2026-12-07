import { useState } from 'react';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { AppDialog } from '../../components/AppDialog';
import { AppIcon } from '../../components/AppIcon';
import { CategoryChip } from '../../components/CategoryChip';
import { Chip } from '../../components/Chip';
import { Combobox, type ComboOption } from '../../components/Combobox';
import { Field } from '../../components/Field';
import { Money } from '../../components/Money';
import { KeyValueList } from '../../components/KeyValueList';
import { Notice } from '../../components/Notice';
import { RatingToggle } from '../../components/RatingToggle';
import { StateLoading } from '../../components/StateLoading';
import { txDetailStrings } from '../../i18n/txDetail';
import { transactionStrings } from '../../i18n/transactions';
import { useT } from '../../i18n/useT';
import { date, money, rate as fmtRate, type Lang } from '../../services/format';
import { DETAIL_PREFIX, TX_DIALOG } from '../../services/txDialogIds';
import { SPEND_KINDS } from '../../services/kinds';
import { accountName, categoryOptions, merchantName, name, palVar, rowLabel } from '../../services/referenceHelpers';
import { parseDetailId, ratePreview, saveRecord, subStart } from '../../services/txDetailCalc';
import type { Deleted, TxRow } from '../../services/txDetailData';
import { useToastStore } from '../../stores/toastStore';
import { useUiStore } from '../../stores/uiStore';
import { isReviewedLock } from '../../services/reviewedLock';
import { useCategories, useFlags, useMerchants } from '../reference/hooks';
import { useAccounts } from './hooks';
import { useDeleteTransaction, useRestoreTransaction, useSaveTransaction, useSetWorth, useSubLinks, useTxDetail } from './detailHooks';
import { useSetReviewed } from '../review/hooks';
import { SubDialogSlots } from '../subscriptions/dialogs';
import { TxDetailTags } from './TxDetailTags';

export { DETAIL_PREFIX };
const NOT_SPEND: readonly string[] = [...SPEND_KINDS, 'declined'];
const SUB_LINK_PREFIX = 'subscription-link-from-tx:';
const SUB_KINDS = ['charge', 'refund', 'declined'];
const toast = (text: string, action?: { label: string; onClick: () => void }) => useToastStore.getState().show(text, action);
const EMPTY: readonly never[] = [];

function Body({ row, lang, onClose, pickSub }: { row: TxRow; lang: Lang; onClose: () => void; pickSub?: string }) {
  const t = useT(txDetailStrings);
  const tt = useT(transactionStrings);
  const openDialog = useUiStore((s) => s.openDialog);
  const cats = useCategories().data ?? EMPTY;
  const merchants = useMerchants().data ?? EMPTY;
  const accounts = useAccounts().data ?? EMPTY;
  const worthOn = useFlags().data?.worth_it === true;
  const save = useSaveTransaction();
  const del = useDeleteTransaction();
  const restore = useRestoreTransaction();
  const worth = useSetWorth();
  const reviewMut = useSetReviewed();

  const manual = row.source === 'manual';
  const foreign = row.currency !== 'EGP';
  const pending = foreign && row.fx_rate == null;
  const showSub = !manual && SUB_KINDS.includes(row.kind ?? '');
  const links = useSubLinks(showSub).data ?? EMPTY;
  const pickedApp = pickSub ? links.find((x) => String(x.id) === pickSub) : undefined;
  const [cat, setCat] = useState(row.category_override ?? '');
  const [note, setNote] = useState(row.note ?? '');
  const [sub, setSub] = useState(pickSub ?? subStart(row));
  const [rate, setRate] = useState('');
  const [rateBad, setRateBad] = useState(false);
  const [error, setError] = useState('');
  const [worthStatus, setWorthStatus] = useState('');
  const [claudeNote, setClaudeNote] = useState(row.subscription_link_source === 'claude');

  const common = { noOptionsText: tt('noOptions'), clearText: tt('clear'), openText: tt('open'), closeText: tt('close') };
  const currency = row.currency ?? 'EGP';
  const label = rowLabel(row, merchants);
  const cur = row.category_override;
  const eff = cur ? undefined : cats.find((c) => c.id === row.category_id);
  const autoLabel = eff ? t('cat_auto', { v: name(eff, lang) }) : t('auto');
  const catOptions: ComboOption[] = [
    { value: '', label: autoLabel },
    ...categoryOptions(cats, cur, !NOT_SPEND.includes(row.kind ?? '')).map((o) => ({
      value: o.value, label: lang === 'ar' ? o.labelAr : o.label, icon: o.icon ?? undefined, color: palVar(o.color, o.colorHex),
    })),
  ];
  const mine = links.filter((x) => x.merchant_id === row.merchant_id);
  const autoSub = t('sub_auto', { v: mine.length === 1 && mine[0] ? mine[0].name : t('sub_none') });
  const subOptions: ComboOption[] = [
    { value: '', label: autoSub }, { value: '-', label: t('sub_not') },
    ...links.map((x) => ({ value: String(x.id), label: x.name, logo: x.logo_data ?? null, sub: x.plan || undefined })),
  ];
  const locked = row.reviewed === true;
  const dirty = cat !== (row.category_override ?? '') || note !== (row.note ?? '') || (showSub && sub !== (pickSub ?? subStart(row))) || rate !== '';
  const preview = pending ? ratePreview(Number(row.amount), rate) : null;

  const onSave = async () => {
    const rec = saveRecord({ cat, note, sub: showSub ? sub : null, subStart: subStart(row), rate: pending ? rate : null });
    setError('');
    if (rec === 'bad-rate') { setRateBad(true); return; }
    try { await save.mutateAsync({ id: row.id, rec }); toast(t('saved')); onClose(); } catch (e) { if (!isReviewedLock(e)) setError(t('fail')); }
  };
  const onDelete = async () => {
    setError('');
    try {
      const gone: Deleted = await del.mutateAsync(row.id);
      onClose();
      toast(t('deleted', { a: money(Number(row.amount), currency, lang) }), gone.rec ? { label: t('undo'), onClick: () => restore.mutate(gone, { onSuccess: () => toast(t('restored')), onError: () => toast(t('restore_fail')) }) } : undefined);
    } catch (e) { if (!isReviewedLock(e)) setError(t('fail_del')); }
  };
  const setReviewed = (reviewed: boolean) => reviewMut.mutate({ id: row.id, reviewed }, {
    onSuccess: () => { toast(t(reviewed ? 'marked' : 'unrev_done')); if (reviewed) onClose(); },
    onError: (e) => { if (!isReviewedLock(e)) toast(t(reviewed ? 'mark_fail' : 'unrev_fail')); },
  });
  const edit = () => openDialog(TX_DIALOG.form(row.id));
  const busy = save.isPending || del.isPending;
  const category = cats.find((c) => c.id === row.category_id);

  return (
    <AppDialog
      open title={t('title')} closeLabel={t('close')} cancelLabel={t('cancel')} onClose={onClose}
      lead={manual ? { label: t('delete'), onClick: () => void onDelete(), disabled: busy || locked } : { label: t('edit'), onClick: edit, danger: false, disabled: locked }}
      primary={manual ? { label: t('edit'), onClick: edit, disabled: locked } : { label: t('save'), onClick: () => void onSave(), disabled: busy || locked }}
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <Typography sx={{ fontWeight: 600 }} dir="auto">{label}</Typography>
          <Typography color="text.secondary">
            <Money amount={Number(row.amount)} currency={currency} lang={lang} /> · {date(row.occurred_at, lang, { day: 'numeric', month: 'short', year: 'numeric' })}
          </Typography>
          {row.account_id && <Typography color="text.secondary">{accountName(row.account_id, accounts, lang)}</Typography>}
          <div className="flex flex-wrap gap-2">
            {locked && <Chip tone="success" icon={<AppIcon name="check" />} label={t('reviewed')} />}
            {manual && <Chip label={t('manual')} />}
            {row.edited && <Chip label={t('edited')} />}
            {manual && category && <CategoryChip name={name(category, lang)} icon={<AppIcon name={category.icon} />} />}
          </div>
          {!locked && (
            <div className="flex flex-col items-start gap-1">
              <Button variant="outlined" startIcon={<AppIcon name="check" />} disabled={dirty || reviewMut.isPending} sx={{ minHeight: 44 }} onClick={() => setReviewed(true)}>{t('mark')}</Button>
              {dirty && <Typography variant="body2" color="text.secondary">{t('dirty')}</Typography>}
            </div>
          )}
        </div>

        {locked && (
          <Notice kind="info" title={t('lock_t')} body={t('lock_b')}
            actions={<Button variant="outlined" disabled={reviewMut.isPending} sx={{ minHeight: 44 }} onClick={() => setReviewed(false)}>{t('unrev')}</Button>} />
        )}
        {error && <Notice kind="err" body={error} />}
        {pickedApp && <Notice kind="info" body={t('sub_picked', { app: pickedApp.name })} />}

        {!manual && (
          <>
            <Combobox {...common} disabled={locked} label={t('cat')} value={cat} onChange={(v) => setCat(v ?? '')} options={catOptions} searchMin={0} />
            <Field id="tx-note" label={t('note')} control={(p) => <TextField {...p} disabled={locked} multiline minRows={2} value={note} onChange={(e) => setNote(e.target.value)} />} />
          </>
        )}

        {showSub && (
          <div className="flex flex-col gap-2">
            <Combobox {...common} disabled={locked} label={t('sub')} value={sub} onChange={(v) => { setSub(v ?? ''); setClaudeNote(false); }} options={subOptions} searchMin={0} />
            <Typography variant="body2" color="text.secondary">{t('sub_help')}</Typography>
            {claudeNote && <Notice kind="info" body={t('sub_claude')} />}
            {mine.length === 0 && row.merchant_id && (
              <>
                <Button variant="outlined" disabled={locked} startIcon={<AppIcon name="plus" />} aria-describedby="tx-sub-new-h" sx={{ minHeight: 44, alignSelf: 'flex-start' }}
                  onClick={() => openDialog(`${SUB_LINK_PREFIX}${row.id}:${row.currency ?? 'EGP'}:${row.merchant_id}`)}>
                  {links.length > 0 ? t('sub_link') : t('sub_new', { m: merchantName(merchants, row.merchant_id) })}
                </Button>
                <Typography id="tx-sub-new-h" variant="body2" color="text.secondary">{links.length > 0 ? t('sub_link_h') : t('sub_new_h')}</Typography>
              </>
            )}
          </div>
        )}

        {foreign && !pending && (
          <KeyValueList items={[
            { label: t('usd'), value: <Money amount={Number(row.amount)} currency={currency} lang={lang} /> },
            { label: t('rate'), value: <span dir="ltr">{fmtRate(row.fx_rate ?? 0)}</span> },
            { label: t('egp'), value: <Money amount={Number(row.amount_egp)} currency="EGP" lang={lang} /> },
            { label: t('src'), value: t(row.fx_source === 'manual' ? 'src_manual' : 'src_api') },
          ]} />
        )}
        {pending && (
          <div className="flex flex-col gap-2">
            <Typography color="text.secondary">{t('pending_h')}</Typography>
            <Field id="tx-rate" label={t('rate_in')} error={rateBad ? t('e_rate') : undefined}
              control={(p) => <TextField {...p} disabled={locked} value={rate} placeholder="0.00" autoComplete="off" slotProps={{ htmlInput: { inputMode: 'decimal', dir: 'ltr' } }}
                onChange={(e) => { setRate(e.target.value); setRateBad(false); }} />} />
            <Typography variant="body2" color="text.secondary" aria-live="polite">{preview === null ? '' : t('preview', { a: money(preview, 'EGP', lang) })}</Typography>
          </div>
        )}

        <TxDetailTags row={row} lang={lang} disabled={locked} />

        {worthOn && SPEND_KINDS.some((k) => k === row.kind) && (
          <section className="flex flex-col gap-2">
            <Typography variant="h3" component="h3">{t('worth')}</Typography>
            <RatingToggle disabled={locked} value={row.worth_it} label={t('worth')} yesLabel={t('worth_yes')} noLabel={t('worth_no')}
              onChange={(v) => worth.mutate({ id: row.id, value: v }, { onSuccess: () => setWorthStatus(t('worth_saved')), onError: (e) => setWorthStatus(isReviewedLock(e) ? '' : t('worth_fail')) })} />
            <Typography variant="body2" color="text.secondary">{t('worth_help')}</Typography>
            <div role="status" aria-live="polite" className="sr-only">{worthStatus}</div>
          </section>
        )}
      </div>
    </AppDialog>
  );
}

/** The detail dialog of one transaction: loads the row, then shows the editor. */
export function TransactionDetail({ id, pickSub }: { id: string; pickSub?: string }) {
  const t = useT(txDetailStrings);
  const lang = useUiStore((s) => s.lang);
  const close = useUiStore((s) => s.closeDialog);
  const q = useTxDetail(id);
  if (q.data) return <Body row={q.data} lang={lang} onClose={close} pickSub={pickSub} />;
  const wait = { open: true, title: t('title'), closeLabel: t('close'), cancelLabel: t('cancel'), onClose: close };
  if (q.isError) {
    return <AppDialog {...wait} primary={{ label: t('retry'), onClick: () => void q.refetch() }}><Notice kind="err" body={t('load_fail')} /></AppDialog>;
  }
  return <AppDialog {...wait} primary={{ label: t('save'), onClick: close, disabled: true }}><StateLoading label={t('loading')} rows={3} /></AppDialog>;
}

/** Mounted once in the shell: opens when the UI store holds `transaction-detail:<id>`. */
export function TransactionDetailHost() {
  const t = useT(txDetailStrings);
  const dialog = useUiStore((s) => s.dialog);
  const open = useUiStore((s) => s.openDialog);
  if (dialog?.startsWith(SUB_LINK_PREFIX)) {
    // `<transaction id>:<currency>:<merchant id>`: the first two have no colon. Closing or saving returns to the transaction.
    const [txId = '', currency = 'EGP', ...rest] = dialog.slice(SUB_LINK_PREFIX.length).split(':');
    return (
      <SubDialogSlots current={{ kind: 'link', rowId: null, fromTxn: { merchantId: rest.join(':'), currency } }}
        onClose={() => open(TX_DIALOG.detail(txId))} onSaved={(linkId) => open(`${TX_DIALOG.detail(txId)}:${linkId}`)}
        pick={{ onPick: (linkId, app) => { open(`${TX_DIALOG.detail(txId)}:${linkId}`); toast(t('sub_picked', { app })); } }} />
    );
  }
  if (!dialog?.startsWith(DETAIL_PREFIX)) return null;
  const { id, pickSub } = parseDetailId(dialog.slice(DETAIL_PREFIX.length));
  return <TransactionDetail key={dialog} id={id} pickSub={pickSub} />;
}
