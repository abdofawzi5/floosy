import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { Avatar } from '../../components/Avatar';
import { AppIcon } from '../../components/AppIcon';
import { Chip } from '../../components/Chip';
import { Card } from '../../components/Card';
import { Money } from '../../components/Money';
import { StateEmpty } from '../../components/StateEmpty';
import { StateError } from '../../components/StateError';
import { StateLoading } from '../../components/StateLoading';
import { TxRow } from '../../components/TxRow';
import { useUiStore } from '../../stores/uiStore';
import { CHIP_KEY } from './rowView';
import type { useTransactionsPage } from './useTransactionsPage';

type Page = ReturnType<typeof useTransactionsPage>;

// Detail (task 386) and manual form (387) listen for these dialog ids in the UI store.
export const DIALOG = { detail: (id: string) => `transaction-detail:${id}`, form: (id: string) => `transaction-form:${id}`, add: 'transaction-add' } as const;

/** The list card: loading, error, the three empty states, day groups, Load more. */
export function TransactionList({ page }: { page: Page }) {
  const { t, lang, rows, total, list, emptyKind, clearAll } = page;
  const open = useUiStore((s) => s.openDialog);
  if (list.isPending) return <StateLoading label={t('loading')} rows={4} />;
  if (list.isError) return <StateError title={t('error')} body={t('errorBody')} retryLabel={t('retry')} onRetry={list.retry} />;
  if (!total) {
    if (emptyKind === 'hidden') return <StateEmpty title={t('noHidden')} body={t('noHiddenBody')} icon={<AppIcon name="list" />} />;
    if (emptyKind === 'none') return <StateEmpty title={t('none')} body={t('noneBody')} icon={<AppIcon name="list" />} action={<Button variant="outlined" onClick={clearAll}>{t('clearAll')}</Button>} />;
    return <StateEmpty title={t('empty', { m: page.monthName })} body={t('emptyBody')} icon={<AppIcon name="list" />} action={<Button variant="contained" onClick={() => open(DIALOG.add)}>{t('add')}</Button>} />;
  }
  return (
    <div className="flex flex-col gap-2">
      {rows.map((g) => (
        <div key={g.day}>
          <Typography variant="h3" component="h2" className="flex items-center justify-between py-2">
            <span>{g.day}</span>
            {g.spend > 0 && <Typography component="span" color="text.secondary"><Money amount={g.spend} lang={lang} /></Typography>}
          </Typography>
          <Card>
            {g.rows.map((r) => (
              <TxRow
                key={r.item.id} title={r.title} meta={r.meta} label={r.label} lang={lang}
                amount={r.amount.amount} currency={r.amount.currency} sign={r.amount.sign} muted={r.amount.muted} struck={r.amount.struck}
                lead={<Avatar name="" icon={r.icon} color={r.color} size={40} />}
                chips={r.chip && <Chip label={t(CHIP_KEY[r.chip])} />}
                onClick={() => open(r.item.hidden ? DIALOG.form(r.item.id) : DIALOG.detail(r.item.id))}
              />
            ))}
          </Card>
        </div>
      ))}
      {list.hasNext && <Button variant="outlined" disabled={list.fetchingNext} onClick={list.loadMore} sx={{ minHeight: 44 }}>{list.fetchingNext ? t('loadingMore') : t('more')}</Button>}
    </div>
  );
}
