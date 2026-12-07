import { useState } from 'react';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { Avatar } from '../../components/Avatar';
import { Card } from '../../components/Card';
import { Chip } from '../../components/Chip';
import { IconActionButton } from '../../components/IconActionButton';
import { StateError } from '../../components/StateError';
import { StateLoading } from '../../components/StateLoading';
import { TxRow } from '../../components/TxRow';
import { reviewStrings } from '../../i18n/review';
import { transactionStrings } from '../../i18n/transactions';
import { useT } from '../../i18n/useT';
import { isReviewedLock } from '../../services/reviewedLock';
import { TX_DIALOG } from '../../services/txDialogIds';
import { useToastStore } from '../../stores/toastStore';
import { useUiStore } from '../../stores/uiStore';
import { useCategories, useMerchants } from '../reference/hooks';
import { CHIP_KEY, rowView } from '../transactions/rowView';
import { useSetReviewed, useUnreviewed } from './hooks';

const STEP = 5;

/** First section of the Review page: unreviewed transactions, five at a time, one "Mark reviewed" check per row. Hidden when there are none. */
export function UnreviewedSection() {
  const t = useT(reviewStrings);
  const tx = useT(transactionStrings);
  const lang = useUiStore((s) => s.lang);
  const open = useUiStore((s) => s.openDialog);
  const q = useUnreviewed();
  const categories = useCategories();
  const merchants = useMerchants();
  const mark = useSetReviewed();
  const [shown, setShown] = useState(STEP);

  const onMark = async (id: string) => {
    if (mark.isPending) return; // one write at a time
    const toast = useToastStore.getState().show;
    try {
      await mark.mutateAsync({ id, reviewed: true });
      toast(t('marked'));
    } catch (e) {
      // The lock error already has its own global toast.
      if (!isReviewedLock(e)) toast(t('mark_fail'));
    }
  };

  if (q.isPending || categories.isPending || merchants.isPending) return <div className="mb-4"><StateLoading label={t('loading')} rows={2} /></div>;
  if (q.isError) return <div className="mb-4"><StateError title={t('err')} body={t('err_b')} retryLabel={t('retry')} onRetry={() => void q.refetch()} /></div>;
  const all = q.data?.rows ?? [];
  if (!all.length) return null;
  const total = q.data?.total ?? all.length;
  const visible = all.slice(0, shown);
  const left = all.length - visible.length;
  const ctx = { lang, categories: categories.data ?? [], merchants: merchants.data ?? [], accounts: [], text: tx };

  return (
    <div className="mb-4" data-review-unreviewed>
      <Card title={t('un_t')} action={<Chip label={total} />}>
        <Typography variant="body2" color="text.secondary" className="mb-2">{t('un_sub')}</Typography>
        <ul className="m-0 list-none p-0">
          {visible.map((x) => {
            const r = rowView(x, ctx);
            return (
              <li key={x.id}>
                <TxRow
                  title={r.title} meta={r.meta} label={r.label} lang={lang}
                  amount={r.amount.amount} currency={r.amount.currency} sign={r.amount.sign} muted={r.amount.muted} struck={r.amount.struck}
                  lead={<Avatar name="" icon={r.icon} color={r.color} size={40} />}
                  chips={r.chip && <Chip label={tx(CHIP_KEY[r.chip])} />}
                  onClick={() => open(TX_DIALOG.detail(x.id))}
                  action={<IconActionButton icon="check" label={t('mark_x', { n: r.title })} onClick={() => void onMark(x.id)} disabled={mark.isPending} />}
                />
              </li>
            );
          })}
        </ul>
        {left > 0 && <Button fullWidth variant="text" onClick={() => setShown(shown + STEP)}>{t('more', { n: Math.min(STEP, left) })}</Button>}
        <Typography variant="caption" color="text.secondary" className="mt-2 block">{t('un_shown', { a: visible.length, n: total })}</Typography>
      </Card>
    </div>
  );
}
