import Fab from '@mui/material/Fab';
import Typography from '@mui/material/Typography';
import { AppDialog } from '../../components/AppDialog';
import { AppIcon } from '../../components/AppIcon';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { Money } from '../../components/Money';
import { Notice } from '../../components/Notice';
import { StateLoading } from '../../components/StateLoading';
import { merchantsStrings } from '../../i18n/merchants';
import { txFormStrings } from '../../i18n/txForm';
import { useT } from '../../i18n/useT';
import { rowLabel } from '../../services/referenceHelpers';
import { ADD_ID } from '../../services/txDialogIds';
import { parseFormDialog } from '../../services/txFormCalc';
import type { TxFormRow } from '../../services/txFormCalc';
import { useUiStore } from '../../stores/uiStore';
import { MerchantEditDialog } from '../merchants/MerchantEditDialog';
import { useMerchantList } from '../merchants/hooks';
import { useCategories, useMerchants, useTags } from '../reference/hooks';
import { useMerchantTxCount, useTxForm } from './formHooks';
import { useAccounts } from './hooks';
import { TagsBlock, TxFormFields } from './TxFormFields';
import { useTransactionForm } from './useTransactionForm';

const EMPTY: readonly never[] = [];

/** Rename of the merchant of an SMS row. The form is hidden meanwhile (one dialog at a time) and comes back on close. */
function RenameMerchant({ id, onClose }: { id: string; onClose: () => void }) {
  const t = useT(txFormStrings);
  const tm = useT(merchantsStrings);
  const q = useMerchantList();
  const merchant = q.data?.find((m) => m.id === id);
  if (merchant) return <MerchantEditDialog merchant={merchant} t={tm} onClose={onClose} />;
  if (!q.isError && !q.data) return null;
  return <AppDialog open title={t('rename')} closeLabel={t('close')} cancelLabel={t('cancel')} onClose={onClose} hideCancel primary={{ label: t('close'), onClick: onClose }}><Notice kind="err" body={t('load_fail')} /></AppDialog>;
}

function FormBody({ row, prefill, onClose }: { row: TxFormRow | null; prefill: { amount: string; day: string } | null; onClose: () => void }) {
  const t = useT(txFormStrings);
  const lang = useUiStore((s) => s.lang);
  const cats = useCategories().data ?? EMPTY;
  const merchants = useMerchants().data ?? EMPTY;
  const accounts = useAccounts().data ?? EMPTY;
  const tags = useTags().data ?? EMPTY;
  const x = useTransactionForm({ row, prefill, cats, lang, onClose });
  const count = useMerchantTxCount(x.bank && row?.merchant_id ? row.merchant_id : null).data ?? null;
  const common = { closeLabel: t('close'), cancelLabel: t('cancel'), onClose };
  const detail = row && <Typography color="text.secondary" component="p"><Money amount={Number(row.amount)} currency={row.currency} lang={lang} /> · <span dir="auto">{rowLabel(row, merchants)}</span></Typography>;

  const lead = !row || x.retry ? undefined
    : x.bank ? { label: t(row.hidden ? 'unhide' : 'hide'), onClick: () => (row.hidden ? void x.hideRow(false) : x.setMode('hide')), disabled: x.busy, danger: false }
      : { label: t('delete'), onClick: () => x.setMode('delete'), disabled: x.busy };

  return (
    <>
      <AppDialog open={x.mode === 'form'} title={t(row ? 'edit' : 'add')} {...common} lead={lead}
        primary={{ label: t(x.retry ? 'save_tags' : 'save'), onClick: () => void x.submit(), disabled: x.busy }}>
        <form noValidate onSubmit={(e) => { e.preventDefault(); void x.submit(); }} className="flex flex-col gap-4">
          {x.error && <Notice kind="err" body={x.error} />}
          {x.retry
            ? <TagsBlock f={x.f} patch={x.patch} tags={tags} lang={lang} saved={[...x.retry.have]} />
            : <TxFormFields f={x.f} errors={x.errors} row={row} bank={x.bank} lang={lang} note={x.note} patch={x.patch} setKind={x.setKind} setAcct={x.setAcct}
                cat={x.cat} spend={x.spend} today={x.today} accounts={accounts} merchants={merchants} tags={tags} categories={cats}
                txCount={count} onRename={() => x.setMode('rename')} />}
          <button type="submit" hidden />
        </form>
      </AppDialog>
      <ConfirmDialog open={x.mode === 'hide'} title={t('hide_q')} body={t('hide_b')} confirmLabel={t('hide_yes')} cancelLabel={t('cancel')} closeLabel={t('close')}
        danger={false} busy={x.busy} detail={detail} onConfirm={() => void x.hideRow(true)} onCancel={() => x.setMode('form')} />
      <ConfirmDialog open={x.mode === 'delete'} title={t('delete_q')} body={t('delete_b')} confirmLabel={t('delete_yes')} cancelLabel={t('keep')} closeLabel={t('close')}
        busy={x.busy} detail={detail} onConfirm={() => void x.deleteRow()} onCancel={() => x.setMode('form')} />
      {x.mode === 'rename' && row?.merchant_id && <RenameMerchant id={row.merchant_id} onClose={() => x.setMode('form')} />}
    </>
  );
}

/** Loads the row to edit (none for a new one), then shows the form. */
function TransactionForm({ id, prefill }: { id: string | null; prefill: { amount: string; day: string } | null }) {
  const t = useT(txFormStrings);
  const close = useUiStore((s) => s.closeDialog);
  const q = useTxForm(id);
  if (id === null) return <FormBody row={null} prefill={prefill} onClose={close} />;
  if (q.data) return <FormBody row={q.data} prefill={null} onClose={close} />;
  const wait = { open: true, title: t('edit'), closeLabel: t('close'), cancelLabel: t('cancel'), onClose: close };
  if (q.isError) return <AppDialog {...wait} primary={{ label: t('retry'), onClick: () => void q.refetch() }}><Notice kind="err" body={t('load_fail')} /></AppDialog>;
  return <AppDialog {...wait} primary={{ label: t('save'), onClick: close, disabled: true }}><StateLoading label={t('loading')} rows={3} /></AppDialog>;
}

/** Mounted once in the shell: opens on `transaction-add`, `transaction-add:<amount>:<day>` or `transaction-form:<id>`. */
export function TransactionFormHost() {
  const dialog = useUiStore((s) => s.dialog);
  const target = parseFormDialog(dialog);
  if (!target) return null;
  return <TransactionForm key={dialog} id={target.id} prefill={target.prefill} />;
}

/** The add button, at the inline end of every screen. */
export function AddTransactionFab() {
  const t = useT(txFormStrings);
  const open = useUiStore((s) => s.openDialog);
  return (
    <Fab color="primary" aria-label={t('fab')} onClick={() => open(ADD_ID)} sx={{ position: 'fixed', display: { xs: 'inline-flex', md: 'none' } }} className="end-4 bottom-[calc(var(--tabbar-h)+var(--space-16))] z-10">
      <AppIcon name="plus" />
    </Fab>
  );
}
