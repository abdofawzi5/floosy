import { KpiCard } from '../../components/KpiCard';
import { Money } from '../../components/Money';
import { reportStrings } from '../../i18n/report';
import { useT } from '../../i18n/useT';
import { useUiStore } from '../../stores/uiStore';
import type { ReportModel } from '../../services/reportView';

interface Props { model: ReportModel; currency: string; link: string; /** The range ends after today: the daily average is "so far". */ future: boolean }

export function ReportKpis({ model: { kpi, span }, currency, link, future }: Props) {
  const t = useT(reportStrings);
  const lang = useUiStore((s) => s.lang);
  const money = (v: number | null) => (v == null ? '—' : <Money amount={v} currency={currency} lang={lang} />);
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      <KpiCard label={t('k_total')} value={money(kpi.total)} hint={t('k_over', { d: span })} href={link} />
      <KpiCard label={t('k_tx')} value={String(kpi.count)} hint={t('k_tx_h')} href={link} />
      <KpiCard label={t('k_avg')} value={money(kpi.perDay)} hint={kpi.perDay == null ? undefined : t(future ? 'k_far' : 'k_over', { d: kpi.days })} />
      <KpiCard label={t('k_txn')} value={money(kpi.perTxn)} hint={t('k_txn_h')} />
    </div>
  );
}
