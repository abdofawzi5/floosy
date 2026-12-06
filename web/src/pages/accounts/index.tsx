import { useState } from 'react';
import { Card } from '../../components/Card';
import { Notice } from '../../components/Notice';
import { PageHeader } from '../../components/PageHeader';
import { StateEmpty } from '../../components/StateEmpty';
import { StateError } from '../../components/StateError';
import { StateLoading } from '../../components/StateLoading';
import { AccountEditDialog } from '../../features/accounts/AccountEditDialog';
import { AccountRow } from '../../features/accounts/AccountRow';
import { useAccounts } from '../../features/accounts/hooks';
import { useTags } from '../../features/reference/hooks';
import { accountsStrings } from '../../i18n/accounts';
import { useT } from '../../i18n/useT';
import { sortAccounts } from '../../services/accountsCalc';
import { accountName } from '../../services/referenceHelpers';
import { useUiStore } from '../../stores/uiStore';

// The page takes no hash params (PageProps-compatible). The editing id is UI state; the row data comes from the query.
export default function AccountsPage() {
  const t = useT(accountsStrings);
  const lang = useUiStore((s) => s.lang);
  const accounts = useAccounts();
  const tags = useTags();
  const [editing, setEditing] = useState<string | null>(null);

  const rows = accounts.data ? sortAccounts(accounts.data, (a) => accountName(a, [], lang)) : [];
  const current = rows.find((a) => a.id === editing);
  let body;
  if (accounts.isPending) body = <StateLoading label={t('loading')} rows={4} />;
  else if (accounts.isError) body = <StateError title={t('err')} body={t('errBody')} retryLabel={t('retry')} onRetry={() => void accounts.refetch()} />;
  else if (!rows.length) body = <StateEmpty title={t('empty')} body={t('emptyBody')} />;
  else body = (
    <div className="flex flex-col gap-3">
      <p className="m-0 text-sm">{rows.length === 1 ? t('count1') : t('count', { n: rows.length })}. {t('hint')}</p>
      {rows.length === 1 && rows[0]?.id === 'cash' && <Notice kind="info" body={t('cashonly')} />}
      {tags.isError && <Notice kind="warn" body={t('tagsErr')} />}
      <Card>{rows.map((a) => <AccountRow key={a.id} account={a} tags={tags.data ?? []} t={t} lang={lang} onEdit={(x) => setEditing(x.id)} />)}</Card>
    </div>
  );
  return (
    <>
      <PageHeader title={t('title')} />
      {body}
      {current && <AccountEditDialog key={current.id} account={current} tags={tags.data ?? []} onClose={() => setEditing(null)} />}
    </>
  );
}
