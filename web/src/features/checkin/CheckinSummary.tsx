import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { AppIcon } from '../../components/AppIcon';
import { Card } from '../../components/Card';
import { Chip } from '../../components/Chip';
import { KpiCard } from '../../components/KpiCard';
import { Money } from '../../components/Money';
import { Notice } from '../../components/Notice';
import { checkinStrings } from '../../i18n/checkin';
import { useT } from '../../i18n/useT';
import type { CheckinSummary as Totals } from '../../services/checkinCalc';
import type { Lang } from '../../services/format';
import type { Category } from '../../types/domain';
import { RegretCard } from './RegretCard';

interface Props {
  totals: Totals;
  range: string;
  month: string;
  streak: number;
  lang: Lang;
  worthOn: boolean;
  categories: readonly Category[];
  busy: boolean;
  failed: boolean;
  onFinish: () => void;
  onReviewSkipped: () => void;
}

export function CheckinSummary({ totals: s, range, month, streak, lang, worthOn, categories, busy, failed, onFinish, onReviewSkipped }: Props) {
  const t = useT(checkinStrings);
  const egp = (v: number) => <Money amount={v} lang={lang} />;
  return (
    <div className="flex flex-col gap-3">
      <Card title={t('sumH')}>
        <div className="flex flex-col gap-3">
          <Typography color="text.secondary">{range}</Typography>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <KpiCard label={t('reviewed')} value={s.reviewed} />
            <KpiCard label={t('changed')} value={s.changed} />
            <KpiCard label={t('skipped')} value={s.skipped} />
            {worthOn ? <KpiCard label={t('notWorthCount')} value={s.notWorth} /> : <KpiCard label={t('weekSpend')} value={egp(s.spend)} />}
          </div>
          {worthOn && <Typography color="text.secondary">{t('weekSpend')}: {egp(s.spend)} · {t('notWorthCount')}: {egp(s.notWorthEgp)}</Typography>}
          <div><Chip icon={<AppIcon name="sparkles" />} label={t('streak', { n: streak })} /></div>
          {s.skipped > 0 && (
            <Notice body={t('nSkipped', { n: s.skipped })} actions={<Button variant="outlined" sx={{ minHeight: 44 }} onClick={onReviewSkipped}>{t('reviewSkipped')}</Button>} />
          )}
          {failed && <Notice kind="err" body={t('fail')} />}
          <Button variant="contained" sx={{ minHeight: 44 }} disabled={busy} onClick={onFinish}>{t('finish')}</Button>
        </div>
      </Card>
      {worthOn && <RegretCard month={month} lang={lang} categories={categories} />}
    </div>
  );
}
