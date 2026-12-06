import { MonthPicker } from '../../components/MonthPicker';
import { PageHeader } from '../../components/PageHeader';
import { StateError } from '../../components/StateError';
import { StateLoading } from '../../components/StateLoading';
import { StateEmpty } from '../../components/StateEmpty';
import { useOverviewHeader } from '../../features/overview/hooks';
import { CategoryChartCard } from '../../features/overview/CategoryChartCard';
import { KpiRow } from '../../features/overview/KpiRow';
import { TrendChartCard } from '../../features/overview/TrendChartCard';
import { overviewStrings } from '../../i18n/overview';
import { useT } from '../../i18n/useT';
import { date, monthLabel } from '../../services/format';
import type { PageProps } from '../../services/routes';
import { useUiStore } from '../../stores/uiStore';

export default function OverviewPage({ params }: PageProps) {
  const t = useT(overviewStrings);
  const lang = useUiStore((s) => s.lang);
  const { totals, months, month, setMonth, latest } = useOverviewHeader(params);
  const picker = months.length > 0 && (
    <MonthPicker months={months} value={month} onChange={setMonth} lang={lang} labels={{ month: t('month'), prev: t('prevMonth'), next: t('nextMonth') }} />
  );
  return (
    <>
      <PageHeader title={t('title')} month={picker || undefined} updated={latest ? t('latest', { d: date(latest, lang) }) : undefined} />
      {totals.isError && <StateError title={t('errTitle')} body={t('errBody')} retryLabel={t('retry')} onRetry={() => void totals.refetch()} />}
      {totals.isPending && <StateLoading label={t('loading')} shape="cards" rows={4} />}
      {totals.isSuccess && months.length === 0 && <StateEmpty title={t('empty', { m: monthLabel(month, lang) })} body={t('emptyBody')} />}
      {totals.isSuccess && months.length > 0 && (
        <div className="flex flex-col gap-4">
          <KpiRow month={month} />
          {/* Slots for later cards: 379 charts, 380 and 381 insights. Each card reads its own query key. */}
          <section data-slot="charts" className="flex flex-col gap-4">
            <TrendChartCard month={month} />
            <CategoryChartCard month={month} />
          </section>
          <section data-slot="insights-a" />
          <section data-slot="insights-b" />
        </div>
      )}
    </>
  );
}
