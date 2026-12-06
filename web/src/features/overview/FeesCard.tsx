import Typography from '@mui/material/Typography';
import { Card } from '../../components/Card';
import { Chip } from '../../components/Chip';
import { Meter } from '../../components/Meter';
import { Money } from '../../components/Money';
import { Notice } from '../../components/Notice';
import { overviewInsightStrings } from '../../i18n/overviewInsights';
import { useT } from '../../i18n/useT';
import { monthLabel } from '../../services/format';
import { useUiStore } from '../../stores/uiStore';
import { InsightState } from './InsightState';
import { useFeesCard } from './insightHooks';

/** Bank fees of the last 6 months. Fees are already inside Spent: this only breaks them down. */
export function FeesCard() {
  const t = useT(overviewInsightStrings);
  const lang = useUiStore((s) => s.lang);
  const { view, empty, pending, failed, retry } = useFeesCard();
  const included = <Chip label={t('inc')} />;
  if (failed || pending || !view) return <InsightState title={t('feeTitle')} failed={failed} retry={retry} />;
  const egp = (v: number) => <Money amount={v} lang={lang} />;
  const fx = <Notice body={t('fx')} />;
  if (empty) {
    return (
      <Card title={t('feeTitle')} action={included}>
        <div className="flex flex-col gap-2"><Typography>{t('feeEmpty')}</Typography><Typography variant="body2" color="text.secondary">{t('feeEmptyB')}</Typography>{fx}</div>
      </Card>
    );
  }
  const count = view.cur.count === 1 ? t('count1') : t('count', { n: view.cur.count });
  return (
    <Card title={t('feeTitle')} action={included}>
      <div className="flex flex-col gap-2">
        <Typography variant="h4" component="p">{egp(view.cur.total)} <Chip label={count} /></Typography>
        <Typography variant="body2" color="text.secondary">{t('month')}</Typography>
        <Typography variant="h3" component="h3" sx={{ fontSize: 'subtitle1.fontSize' }}>{t('last6')}</Typography>
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {view.months.map((m) => (
            <li key={m.month} aria-current={m.month === view.cur.month ? 'date' : undefined} className="grid grid-cols-[6rem_1fr_auto] items-center gap-3">
              <Typography variant="body2">{monthLabel(m.month, lang)}</Typography>
              <Meter value={m.pct} max={100} label={monthLabel(m.month, lang)} decorative />
              {m.total > 0 ? egp(m.total) : <span aria-label={t('noFees')}>–</span>}
            </li>
          ))}
        </ul>
        <Typography variant="body2">{t('total6')}: {egp(view.total)}</Typography>
        {fx}
      </div>
    </Card>
  );
}
