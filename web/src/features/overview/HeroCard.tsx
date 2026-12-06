import type { ReactNode } from 'react';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { AppIcon } from '../../components/AppIcon';
import { Card } from '../../components/Card';
import { Chip } from '../../components/Chip';
import { DataTable } from '../../components/DataTable';
import { Disclosure } from '../../components/Disclosure';
import { Meter } from '../../components/Meter';
import { Money } from '../../components/Money';
import { StateLoading } from '../../components/StateLoading';
import { overviewStrings } from '../../i18n/overview';
import { useT } from '../../i18n/useT';
import { monthLabel, prevMonth, type Lang } from '../../services/format';
import type { ForecastView } from '../../services/overviewHeroView';
import { useUiStore } from '../../stores/uiStore';
import { Fill } from './Fill';
import { useHeroCard } from './heroHooks';

/** The month's headline: spent, change vs last month, left after spending, pace, and how the forecast is worked out. */
export function HeroCard({ month }: { month: string }) {
  const t = useT(overviewStrings);
  const lang = useUiStore((s) => s.lang);
  const { hidden, pending, failed, view, currency } = useHeroCard(month);
  if (hidden || failed) return null; // the KPI row below shows the notice, empty state or error
  if (pending || !view) return <StateLoading label={t('loading')} rows={1} />;
  const M = (v: number) => <Money amount={v} currency={currency} lang={lang} />;
  const m = monthLabel(month, lang), pm = monthLabel(prevMonth(month), lang);
  const { change, forecast: fc } = view;
  const chip = change === null ? null : (
    <Chip
      tone={change === 0 ? undefined : change < 0 ? 'success' : 'warning'}
      icon={change === 0 ? undefined : <AppIcon name={change < 0 ? 'arrow-down' : 'arrow-up'} />}
      label={t(change === 0 ? 'vsSame' : change < 0 ? 'vsDown' : 'vsUp', { p: Math.abs(change), m: pm })}
    />
  );
  return (
    <Card title={view.isCurrent ? t('spent') : t('spentIn', { m })}>
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Typography component="a" variant="h3" href={`#transactions?month=${month}`} color="inherit" sx={{ textDecoration: 'none', minHeight: 44, display: 'inline-flex', alignItems: 'center' }}>
            {M(view.spent)}
          </Typography>
          {chip}
        </div>
        <div className="flex items-baseline justify-between gap-2">
          <Typography>{t('net')}</Typography>
          <Typography sx={{ fontWeight: 600 }}>{M(view.net)}</Typography>
        </div>
        {view.meter && <Meter value={view.meter.value} max={view.meter.max} label={t('net')} />}
        <Typography variant="body2" color="text.secondary">
          {view.isCurrent
            ? <><Fill text={t('pace', { a: '{a}' })} parts={{ a: M(fc?.value ?? view.spent) }} /> · {t('dayOf', { d: view.day, n: view.dim })}</>
            : t('closed')}
        </Typography>
        {fc && <Disclosure label={t('how')}><ForecastTable fc={fc} month={month} lang={lang} M={M} /></Disclosure>}
        <div><Button variant="text" href={`#transactions?month=${month}`} sx={{ minHeight: 44 }}>{t('seeTx')}</Button></div>
      </div>
    </Card>
  );
}

function ForecastTable({ fc, month, lang, M }: { fc: ForecastView; month: string; lang: Lang; M: (v: number) => ReactNode }) {
  const t = useT(overviewStrings);
  const names = fc.names.length ? <Typography component="small" variant="body2" color="text.secondary"> ({fc.names.map((n, i) => <bdi key={i}>{i ? ', ' : ''}{n}</bdi>)})</Typography> : null;
  const rows = [
    [t('fcSpent'), M(fc.spent)],
    [<span key="c">{t('fcCome')}{names}</span>, M(fc.toCome)],
    [<span key="r">{t('fcRest', { d: fc.daysLeft })} <Typography component="small" variant="body2" color="text.secondary"><Fill text={t('fcRate', { a: '{a}' })} parts={{ a: M(fc.rate) }} /></Typography></span>, M(fc.rest)],
    [<strong key="t">{t('fcTotal')}</strong>, <strong key="v">{M(fc.value)}</strong>],
  ];
  return (
    <div className="flex flex-col gap-2">
      <DataTable caption={t('fcCap')} heads={[t('colItem'), t('colAmount')]} rows={rows} numericCols={[1]} />
      <Typography variant="body2" color="text.secondary">{t('fcNote')}</Typography>
      {fc.earlyPace && <Typography variant="body2" color="text.secondary"><Fill text={t('fcEarly', { m: monthLabel(prevMonth(month), lang), a: '{a}' })} parts={{ a: M(fc.rate) }} /></Typography>}
      {fc.pendingUsd > 0 && <Typography variant="body2" color="text.secondary"><Fill text={t('fcUsd', { a: '{a}' })} parts={{ a: <Money amount={fc.pendingUsd} currency="USD" lang={lang} /> }} /></Typography>}
    </div>
  );
}
