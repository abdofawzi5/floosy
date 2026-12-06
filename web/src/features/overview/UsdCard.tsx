import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { Card } from '../../components/Card';
import { Chip } from '../../components/Chip';
import { DataTable } from '../../components/DataTable';
import { Money } from '../../components/Money';
import { overviewInsightStrings } from '../../i18n/overviewInsights';
import { useT } from '../../i18n/useT';
import { monthLabel, rate } from '../../services/format';
import { useUiStore } from '../../stores/uiStore';
import { InsightState } from './InsightState';
import { useUsdCard } from './insightBHooks';

/** The last months' EGP totals converted at each month's stored rate. */
export function UsdCard() {
  const t = useT(overviewInsightStrings);
  const lang = useUiStore((s) => s.lang);
  const { rows, empty, pending, failed, retry } = useUsdCard();
  if (failed || pending || !rows) return <InsightState title={t('usdTitle')} failed={failed} retry={retry} />;
  if (empty) return <Card title={t('usdTitle')}><Typography color="text.secondary">{t('usdEmpty')}</Typography></Card>;
  const table = rows.map((r) => [
    monthLabel(r.month, lang),
    <Money key="e" amount={r.egp} currency="EGP" lang={lang} />,
    r.rate === null ? '' : <span key="r" dir="ltr">{rate(r.rate)}</span>,
    r.state === 'missing'
      ? <span key="u" className="flex flex-wrap items-center gap-1"><Chip tone="warning" label={t('usdNone')} /><Button variant="text" href="#settings?tab=rates" sx={{ minHeight: 44 }}>{t('usdAdd')}</Button></span>
      : <span key="u" className="flex flex-wrap items-center gap-1"><Money amount={r.usd ?? 0} currency="USD" lang={lang} />{r.state === 'estimated' && <Chip label={t('usdEst')} title={t('usdEstTip')} />}</span>,
  ]);
  return (
    <Card title={t('usdTitle')}>
      <div className="flex flex-col gap-2">
        <DataTable caption={t('usdTitle')} heads={[t('usdMonth'), t('usdEgp'), t('usdRate'), t('usdUsd')]} rows={table} numericCols={[1, 2, 3]} />
        {rows.some((r) => r.state === 'estimated') && <Typography variant="body2" color="text.secondary">{t('usdFoot')}</Typography>}
      </div>
    </Card>
  );
}
