import Typography from '@mui/material/Typography';
import { Card } from '../../components/Card';
import { ChartCard } from '../../components/ChartCard';
import { DataTable } from '../../components/DataTable';
import { HeatGrid } from '../../components/HeatGrid';
import { Money } from '../../components/Money';
import { overviewInsightStrings } from '../../i18n/overviewInsights';
import { useT } from '../../i18n/useT';
import { date, money, weekdayNames } from '../../services/format';
import { useUiStore } from '../../stores/uiStore';
import { InsightState } from './InsightState';
import { useHeatmapCard } from './insightHooks';

/** Daily spending calendar (Monday first), no-spend streaks, and the same data as a table. */
export function HeatmapCard({ month }: { month: string }) {
  const t = useT(overviewInsightStrings);
  const lang = useUiStore((s) => s.lang);
  const { hidden, empty, view, currency, pending, failed, retry } = useHeatmapCard(month);
  if (hidden) return null;
  if (failed || pending || !view) return <InsightState title={t('hmTitle')} failed={failed} retry={retry} />;
  if (empty) return <Card title={t('hmTitle')}><Typography color="text.secondary">{t('hmEmpty')}</Typography></Card>;
  const P = (v: number) => money(v, currency, lang);
  const dayText = (d: number) => date(`${month}-${String(d).padStart(2, '0')}`, lang);
  const nDays = (n: number) => (n === 1 ? t('day1') : t('days', { n }));
  const cells = view.cells.map((c) => ({
    day: c.day, level: c.level, today: c.today, disabled: c.future,
    label: c.future ? undefined : t('on', { d: dayText(c.day), a: c.spent ? P(c.spent) : t('none') }),
  }));
  const range = [`${P(0)}`, ...view.cuts.map((c) => t('upTo', { a: P(c) })), ...(view.cuts.length ? [t('overA', { a: P(view.cuts[view.cuts.length - 1] ?? 0) })] : [])];
  const rows = view.cells.filter((c) => !c.future).map((c) => [dayText(c.day), c.spent ? <Money key={c.day} amount={c.spent} currency={currency} lang={lang} /> : t('none')]);
  const stat = (label: string, n: number) => (
    <div><Typography variant="body2" color="text.secondary">{label}</Typography><Typography variant="h5" component="p">{nDays(n)}</Typography></div>
  );
  return (
    <ChartCard
      title={t('hmTitle')} sub={t('hmSub')} labels={{ table: t('asTable'), chart: t('asCal') }}
      chart={(
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-3">{stat(t('streak'), view.now)}{stat(t('longest'), view.longest)}</div>
          <HeatGrid cells={cells} offset={view.offset} weekdays={weekdayNames(lang)} ariaLabel={t('cal')} hint={t('pick')} />
          <Typography variant="caption" color="text.secondary">{t('less')} ▪ {t('more')} · {range.join(' / ')}</Typography>
        </div>
      )}
      table={<DataTable caption={t('hmTitle')} heads={[t('day'), t('spent')]} rows={rows} numericCols={[1]} />}
    />
  );
}
