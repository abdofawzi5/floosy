import Button from '@mui/material/Button';
import { PageHeader } from '../../components/PageHeader';
import { PayCard } from '../../features/subscriptions/PayCard';
import { SoonCard } from '../../features/subscriptions/SoonCard';
import { SubscriptionList } from '../../features/subscriptions/SubscriptionList';
import { SubDialogSlots, useSubDialogs } from '../../features/subscriptions/dialogs';
import { useLatestBankSms } from '../../features/subscriptions/hooks';
import { WatchCards } from '../../features/subscriptions/WatchCards';
import { subscriptionsStrings } from '../../i18n/subscriptions';
import { useT } from '../../i18n/useT';
import { date } from '../../services/format';
import { useUiStore } from '../../stores/uiStore';

export default function SubscriptionsPage() {
  const t = useT(subscriptionsStrings);
  const lang = useUiStore((s) => s.lang);
  const latest = useLatestBankSms().data;
  const { api, current, close } = useSubDialogs();
  return (
    <>
      <PageHeader
        title={t('title')}
        updated={latest ? t('latest', { d: date(latest, lang) }) : undefined}
        actions={<Button variant="outlined" sx={{ minHeight: 44 }} onClick={() => api.open({ kind: 'link', rowId: null })}>{t('add')}</Button>}
      />
      <div className="flex flex-col gap-4">
        <div className="grid gap-4 md:grid-cols-2">
          <PayCard />
          <SoonCard api={api} />
        </div>
        <WatchCards api={api} />
        <SubscriptionList api={api} />
      </div>
      <SubDialogSlots current={current} onClose={close} />
    </>
  );
}
