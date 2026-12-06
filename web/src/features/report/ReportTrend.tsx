import { BarChart } from '../../components/BarChart';
import { ChartCard } from '../../components/ChartCard';
import { DataTable } from '../../components/DataTable';
import { Money } from '../../components/Money';
import { reportStrings } from '../../i18n/report';
import { useT } from '../../i18n/useT';
import { money } from '../../services/format';
import { fmtRange } from '../../services/tagRangeCalc';
import type { ReportModel } from '../../services/reportView';
import { useUiStore } from '../../stores/uiStore';

interface Props { model: ReportModel; currency: string; from: string; to: string; today: string }

export function ReportTrend({ model: { trend }, currency, from, to, today }: Props) {
  const t = useT(reportStrings);
  const lang = useUiStore((s) => s.lang);
  const fmt = (v: number) => money(v, currency, lang);
  const { points, top } = trend;
  const hasBars = points.some((p) => p.value > 0);
  return (
    <ChartCard
      title={t(trend.unit === 'day' ? 't_day' : 't_month')}
      labels={{ table: t('t_table'), chart: t('t_chart') }}
      empty={hasBars ? undefined : { title: t('t_empty') }}
      chart={<BarChart points={points} format={fmt} help={t('t_help')}
        ariaLabel={top ? t('t_alt', { r: fmtRange(from, to, lang, today), p: top.label, a: fmt(top.value) }) : t('t_empty')} />}
      table={<DataTable caption={t(trend.unit === 'day' ? 't_day' : 't_month')} heads={[t('t_period'), t('t_spent'), t('t_count')]} numericCols={[1, 2]}
        rows={points.map((p, i) => [p.label, <Money key={p.key} amount={p.value} currency={currency} lang={lang} />, String(trend.counts[i] ?? 0)])} />}
    />
  );
}
