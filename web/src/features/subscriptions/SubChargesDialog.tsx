import Typography from '@mui/material/Typography';
import { AppDialog } from '../../components/AppDialog';
import { AppIcon } from '../../components/AppIcon';
import { Avatar } from '../../components/Avatar';
import { Card } from '../../components/Card';
import { Chip } from '../../components/Chip';
import { Money } from '../../components/Money';
import { Notice } from '../../components/Notice';
import { StateEmpty } from '../../components/StateEmpty';
import { StateError } from '../../components/StateError';
import { StateLoading } from '../../components/StateLoading';
import { TxRow } from '../../components/TxRow';
import { subscriptionsStrings } from '../../i18n/subscriptions';
import { useT } from '../../i18n/useT';
import { dateWithYear, money } from '../../services/format';
import { rowLabel } from '../../services/referenceHelpers';
import { isCut, totalsByCurrency } from '../../services/subChargesCalc';
import { CHARGES_LIMIT, type ChargesScope } from '../../services/subChargesData';
import type { SubRow } from '../../services/subLinksCalc';
import { kindIcon } from '../../services/transactionRow';
import { useUiStore } from '../../stores/uiStore';
import type { SubData } from './hooks';
import { useCharges } from './linkHooks';

const midOf = (r: SubRow) => r.merchant_id ?? r.id;

export const chargesScope = (row: SubRow): ChargesScope =>
  row.link ? { linkId: row.link.id } : { merchantId: midOf(row), currency: row.currency ?? 'EGP', amount: row.shared ? Number(row.amount) : null };

type Props = { row: SubRow; data: SubData; name: string; onClose: () => void };

/** Read-only list of the charges behind one subscription, with their total. Mount only while open. */
export function SubChargesDialog({ row, data, name, onClose }: Props) {
  const t = useT(subscriptionsStrings);
  const lang = useUiStore((s) => s.lang);
  const q = useCharges(chargesScope(row));
  const rows = q.data?.rows ?? [];
  const count = q.data?.count ?? 0;
  const paid = rows.filter((x) => x.kind !== 'declined');
  const totals = totalsByCurrency(paid);
  return (
    <AppDialog
      open title={t('ch_title', { n: name })} closeLabel={t('lk_close')} cancelLabel={t('lk_close')} onClose={onClose}
      primary={{ label: t('lk_close'), onClick: onClose }} hideCancel
    >
      <div className="flex flex-col gap-3">
        {q.isPending && <StateLoading label={t('loading')} rows={4} />}
        {q.isError && <StateError title={t('ch_err')} body={t('ch_err_b')} retryLabel={t('retry')} onRetry={() => void q.refetch()} />}
        {q.data && !rows.length && <StateEmpty title={t('ch_empty')} body={t('ch_empty_b')} icon={<AppIcon name="list" />} />}
        {q.data && rows.length > 0 && (
          <>
            {row.link
              ? <Typography variant="body2" color="text.secondary">{t('ch_hint')}</Typography>
              : row.shared && <Notice body={t('ch_shared', { a: `⁦${money(Number(row.amount), row.currency ?? 'EGP', lang)}⁩` })} />}
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <Typography>
                <b>{isCut(count) ? t('ch_total_n', { n: paid.length }) : t('ch_total')}</b>{' '}
                {totals.map(([cur, sum], i) => <span key={cur}>{i > 0 && ' · '}<Money amount={sum} currency={cur} lang={lang} /></span>)}
              </Typography>
              <Typography variant="body2" color="text.secondary">{paid.length === 1 ? t('ch_one') : t('ch_n', { n: paid.length })}</Typography>
            </div>
            <Card>
              {rows.map((x) => {
                const title = rowLabel(x, data.ctx.merchants) || name;
                const when = dateWithYear(x.occurred_at, lang);
                return (
                  <TxRow
                    key={x.id} title={title} meta={when} lang={lang} amount={Number(x.amount)} currency={x.currency ?? 'EGP'}
                    muted={x.kind === 'declined'} struck={x.kind === 'declined'}
                    lead={<Avatar name="" icon={kindIcon(x.kind)} size={40} />}
                    chips={x.kind === 'declined' ? <Chip tone="error" label={t('ch_chip_declined')} /> : undefined}
                    label={[title, money(Number(x.amount), x.currency ?? 'EGP', lang), when, x.kind === 'declined' ? t('ch_chip_declined') : ''].filter(Boolean).join(', ')}
                  />
                );
              })}
            </Card>
            {rows.some((x) => x.kind === 'declined') && <Typography variant="caption" color="text.secondary">{t('ch_declined')}</Typography>}
            {isCut(count) && <Typography variant="caption" color="text.secondary">{t('ch_limit', { m: CHARGES_LIMIT, n: count })}</Typography>}
          </>
        )}
      </div>
    </AppDialog>
  );
}
