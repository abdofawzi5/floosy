import { Card } from '../../components/Card';
import { StateError } from '../../components/StateError';
import { StateLoading } from '../../components/StateLoading';
import { overviewChartStrings } from '../../i18n/overviewCharts';
import { useT } from '../../i18n/useT';

interface Props { title: string; failed: boolean; retry?: () => void }

/** A chart card's loading and error faces, so one card failing leaves the rest of the page alone. */
export function ChartState({ title, failed, retry }: Props) {
  const t = useT(overviewChartStrings);
  return (
    <Card title={title}>
      {failed && retry
        ? <StateError title={t('errTitle')} body={t('errBody')} retryLabel={t('retry')} onRetry={retry} />
        : <StateLoading label={t('loading')} rows={3} />}
    </Card>
  );
}
