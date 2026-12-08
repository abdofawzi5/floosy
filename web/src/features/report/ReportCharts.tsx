import { useMemo } from 'react';
import { BarChart } from '../../components/BarChart';
import { ChartCard } from '../../components/ChartCard';
import { DataTable } from '../../components/DataTable';
import { Money } from '../../components/Money';
import { reportStrings } from '../../i18n/report';
import { useT } from '../../i18n/useT';
import { money } from '../../services/format';
import { rankChart, type RankItem, type ReportModel } from '../../services/reportView';
import { txLink, type ReportState } from '../../services/reportParams';
import { useUiStore } from '../../stores/uiStore';

interface CardProps { items: RankItem[]; title: string; param: 'category' | 'tag'; currency: string; state: ReportState; note?: string }

function RankChartCard({ items, title, param, currency, state, note }: CardProps) {
  const t = useT(reportStrings);
  const lang = useUiStore((s) => s.lang);
  const other = t('other');
  const { points, shares } = useMemo(() => rankChart(items, other), [items, other]);
  const fmt = (v: number) => money(v, currency, lang);
  const count = (i: number) => t(items[i]?.count === 1 ? 'n1' : 'n', { n: items[i]?.count ?? 0 });
  const withAria = points.map((p, i) => ({ ...p, actionLabel: t('drill'), ariaLabel: `${p.label}: ${fmt(p.value)}. ${count(i)}.${p.selectable ? ` ${t('drill')}` : ''}` }));
  const open = (id: string) => { location.hash = txLink(state, { [param]: id }); };
  const top = points[0];
  return (
    <ChartCard title={title} sub={note} labels={{ table: t('t_table'), chart: t('t_chart') }} empty={points.some((p) => p.value > 0) ? undefined : { title: t('t_empty') }}
      chart={<BarChart points={withAria} format={fmt} help={t('rc_help')} onSelect={open} ariaLabel={top ? t('rc_alt', { p: top.label, a: fmt(top.value) }) : t('t_empty')} />}
      table={<DataTable caption={title} heads={[t('rc_name'), t('rc_amount'), t('t_count')]} numericCols={[1, 2]}
        rows={points.map((p, i) => [`${p.label} (${shares[i]})`, <Money key={p.key} amount={p.value} currency={currency} lang={lang} />, String(items[i]?.count ?? 0)])}
        onRowClick={(i) => open(items[i]?.id ?? '')} rowLabel={(i) => `${points[i]?.label}. ${t('drill')}`} rowDisabled={(i) => items[i]?.isOther ?? true} />} />
  );
}

/** Spend per category and per tag for the range: the top rows of the rank cards below, as bars. */
export function ReportCharts({ model, currency, state }: { model: ReportModel; currency: string; state: ReportState }) {
  const t = useT(reportStrings);
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <RankChartCard items={model.cats} title={t('by_cat')} param="category" currency={currency} state={state} />
      <RankChartCard items={model.tags} title={t('by_tag')} param="tag" currency={currency} state={state} note={t('tag_note_short')} />
    </div>
  );
}
