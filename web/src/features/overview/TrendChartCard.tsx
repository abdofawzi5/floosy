import Typography from '@mui/material/Typography';
import { BarChart, type BarPoint } from '../../components/BarChart';
import { ChartCard } from '../../components/ChartCard';
import { DataTable } from '../../components/DataTable';
import { Money } from '../../components/Money';
import { overviewChartStrings } from '../../i18n/overviewCharts';
import { useT } from '../../i18n/useT';
import type { PaceDay } from '../../services/overviewTrendView';
import { date, money, monthLabel } from '../../services/format';
import { monthTxHash, paceDayHash } from '../../services/overviewTrendView';
import { useUiStore } from '../../stores/uiStore';
import { ChartState } from './ChartState';
import { usePaceCard, useSixMonthCard } from './chartHooks';

const iso = (s: string) => `⁦${s}⁩`; // keeps an amount in order inside RTL text

/** Spending vs pace and the last 6 months, side by side from md up. */
export function TrendChartCard({ month }: { month: string }) {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <PaceCard month={month} />
      <SixMonthCard month={month} />
    </div>
  );
}

function PaceCard({ month }: { month: string }) {
  const t = useT(overviewChartStrings);
  const lang = useUiStore((s) => s.lang);
  const { currency, view, hidden, pending, failed, retry } = usePaceCard(month);
  if (hidden) return null;
  if (failed || pending || !view) return <ChartState title={t('pace')} failed={failed} retry={retry} />;
  const m = monthLabel(month, lang), P = (v: number) => iso(money(v, currency, lang));
  if (view.empty) return <ChartCard title={t('pace')} chart={null} table={null} labels={{ table: t('table'), chart: t('chart') }} empty={{ title: t('ePace', { m }), body: t('ePaceB') }} />;
  const { end, dim, day, total } = view;
  const sub = end === null ? t('paceClosed', { a: P(total) }) : t('paceSub', { d: day, n: dim, a: P(end) });
  const alt = end === null ? t('paceAltClosed', { m, a: P(total) }) : t('paceAlt', { m, a: P(total), d: day, f: P(end), n: dim });
  const dayName = (n: number) => date(`${month}-${String(n).padStart(2, '0')}`, lang);
  const acts = (d: PaceDay) => !d.future && d.that > 0;
  const open = (n: number) => { location.hash = paceDayHash(month, n); };
  const points: BarPoint[] = view.days.map((d) => ({
    key: String(d.day), value: d.that, tick: String(d.day), label: acts(d) ? dayName(d.day) : t('dayNone', { d: dayName(d.day) }),
    selectable: acts(d), ariaLabel: acts(d) ? t('dayAria', { d: dayName(d.day), a: P(d.that) }) : t('dayNone', { d: dayName(d.day) }), actionLabel: t('dayAct', { d: dayName(d.day) }),
  }));
  const shown = view.days.filter(acts);
  const rows = shown.map((d) => [String(d.day), <Money key="a" amount={d.that} currency={currency} lang={lang} />, <Money key="b" amount={d.run} currency={currency} lang={lang} />]);
  if (end !== null) rows.push([t('fc'), <Money key="f" amount={end} currency={currency} lang={lang} />, <span key="e" />]);
  return (
    <ChartCard
      title={t('pace')} sub={sub} labels={{ table: t('table'), chart: t('chart') }}
      chart={<BarChart points={points} format={(v) => money(v, currency, lang)} ariaLabel={alt} help={t('help')} onSelect={(k) => open(Number(k))} />}
      table={<DataTable caption={alt} heads={[t('tDay'), t('tThat'), t('tRun')]} rows={rows} numericCols={[1, 2]}
        onRowClick={(r) => open(shown[r]?.day ?? 0)} rowDisabled={(r) => r >= shown.length} rowLabel={(r) => t('dayAct', { d: dayName(shown[r]?.day ?? 1) })} />}
    />
  );
}

function SixMonthCard({ month }: { month: string }) {
  const t = useT(overviewChartStrings);
  const lang = useUiStore((s) => s.lang);
  const { currency, view, pending, failed, retry } = useSixMonthCard(month);
  if (failed || pending || !view) return <ChartState title={t('m6')} failed={failed} retry={retry} />;
  const labels = { table: t('table'), chart: t('chart') };
  if (view.empty) return <ChartCard title={t('m6')} chart={null} table={null} labels={labels} empty={{ title: t('e6'), body: t('ePaceB') }} />;
  const name = (m: string) => monthLabel(m, lang);
  const notes = (
    <>
      {view.estimated && <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>{t('m6Est')}</Typography>}
      {view.noRate.map((m) => <Typography key={m} variant="body2" color="text.secondary" sx={{ mt: 1 }}>{t('m6NoRate', { m: name(m) })}</Typography>)}
    </>
  );
  const points: BarPoint[] = view.values.map((x) => ({
    key: x.month, value: x.v ?? 0, label: name(x.month) + (x.est ? ' *' : ''), tick: date(`${x.month}-01`, lang, { month: 'short' }), tickSub: x.month.slice(0, 4),
    selectable: !!x.v, ariaLabel: `${name(x.month)}: ${money(x.v ?? 0, currency, lang)}. ${t('m6Act', { m: name(x.month) })}`, actionLabel: t('m6Act', { m: name(x.month) }),
  }));
  const open = (m: string) => { location.hash = monthTxHash(m); };
  const rows = view.values.map((x) => [name(x.month) + (x.est ? ' *' : ''), x.v === null ? '—' : <Money key={x.month} amount={x.v} currency={currency} lang={lang} />]);
  return (
    <ChartCard
      title={t('m6')} sub={t('m6Sub', { c: currency })} labels={labels}
      chart={<><BarChart points={points} format={(v) => money(v, currency, lang)} ariaLabel={t('m6Alt', { c: currency })} help={t('m6Help')} onSelect={open} />{notes}</>}
      table={<><DataTable caption={t('m6Sub', { c: currency })} heads={[t('tMonth'), t('tTotal')]} rows={rows} numericCols={[1]}
        onRowClick={(r) => open(view.values[r]?.month ?? '')} rowDisabled={(r) => !view.values[r]?.v} rowLabel={(r) => t('m6Act', { m: name(view.values[r]?.month ?? '') })} />{notes}</>}
    />
  );
}
