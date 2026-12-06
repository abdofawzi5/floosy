import { Card } from '../../components/Card';
import { StateError } from '../../components/StateError';
import { StateLoading } from '../../components/StateLoading';
import { overviewInsightStrings } from '../../i18n/overviewInsights';
import { useT } from '../../i18n/useT';

/** An insight card's loading and error faces, so one card failing leaves the rest alone. */
export function InsightState({ title, failed, retry }: { title: string; failed: boolean; retry: () => void }) {
  const t = useT(overviewInsightStrings);
  return (
    <Card title={title}>
      {failed
        ? <StateError title={t('errTitle')} body={t('errBody')} retryLabel={t('retry')} onRetry={retry} />
        : <StateLoading label={t('loading')} rows={2} />}
    </Card>
  );
}
