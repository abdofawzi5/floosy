import type { ReactNode } from 'react';
import { Card } from '../../components/Card';
import { StateError } from '../../components/StateError';
import { StateLoading } from '../../components/StateLoading';
import { subscriptionsStrings } from '../../i18n/subscriptions';
import { useT } from '../../i18n/useT';
import { useSubCard, type SubData } from './hooks';

/** One Subscriptions card with its own loading, error and ready state. Children get the loaded data. */
export function SubCardFrame({ title, rows = 3, children }: { title?: string; rows?: number; children: (d: SubData) => ReactNode }) {
  const t = useT(subscriptionsStrings);
  const card = useSubCard();
  return (
    <Card title={title}>
      {card.status === 'pending' && <StateLoading label={t('loading')} rows={rows} />}
      {card.status === 'error' && <StateError title={t('err_t')} body={t('err_b')} retryLabel={t('retry')} onRetry={card.retry} />}
      {card.status === 'ready' && children(card.data)}
    </Card>
  );
}
