import Typography from '@mui/material/Typography';
import { AppIcon } from '../../components/AppIcon';
import { Card } from '../../components/Card';
import { Money } from '../../components/Money';
import { RankList } from '../../components/RankList';
import { StateError } from '../../components/StateError';
import { StateLoading } from '../../components/StateLoading';
import { checkinStrings } from '../../i18n/checkin';
import { useT } from '../../i18n/useT';
import { monthLabel, type Lang } from '../../services/format';
import { name, palVar } from '../../services/referenceHelpers';
import type { Category } from '../../types/domain';
import { useRegret } from './hooks';

/** This month's spending marked not worth it, by category (flag worth_it). Not part of any total. */
export function RegretCard({ month, lang, categories }: { month: string; lang: Lang; categories: readonly Category[] }) {
  const t = useT(checkinStrings);
  const q = useRegret(month);
  const m = monthLabel(month, lang);
  const rows = (q.data ?? []).map((r) => {
    const cat = categories.find((c) => c.id === r.categoryId);
    const label = cat ? name(cat, lang) : t('uncat');
    return { id: r.categoryId ?? 'none', label, tile: <AppIcon name={cat?.icon} />, value: r.egp, color: cat ? palVar(cat.color, cat.color_hex) : undefined, amount: <Money amount={r.egp} lang={lang} />,
      caption: t('purchases', { n: r.count }), ariaLabel: `${label}: ${r.count}` };
  });
  return (
    <Card title={t('regretTitle')}>
      {q.isPending && <StateLoading label={t('loading')} rows={2} />}
      {q.isError && <StateError title={t('regretFail')} body={t('loadFailBody')} retryLabel={t('again')} onRetry={() => void q.refetch()} />}
      {q.isSuccess && (
        <>
          <Typography variant="body2" color="text.secondary">{t('regretSub', { m })}</Typography>
          {rows.length > 0 && <Typography variant="h5" component="p"><Money amount={rows.reduce((s, r) => s + r.value, 0)} lang={lang} /> <Typography component="span" variant="body2" color="text.secondary">{t('total')}</Typography></Typography>}
          <RankList rows={rows} empty={{ title: t('regretEmpty', { m }), body: t('regretEmptyBody') }} />
        </>
      )}
    </Card>
  );
}
