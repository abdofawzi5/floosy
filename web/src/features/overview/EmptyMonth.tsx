import Button from '@mui/material/Button';
import { StateEmpty } from '../../components/StateEmpty';
import { overviewStrings } from '../../i18n/overview';
import { useT } from '../../i18n/useT';
import { monthLabel } from '../../services/format';
import { useUiStore } from '../../stores/uiStore';

/** "No spending in {month}" with the Add-transaction button (the same add form as the Transactions screen). */
export function EmptyMonth({ month }: { month: string }) {
  const t = useT(overviewStrings);
  const lang = useUiStore((s) => s.lang);
  const openDialog = useUiStore((s) => s.openDialog);
  const action = <Button variant="outlined" sx={{ minHeight: 44 }} onClick={() => openDialog('transaction-add')}>{t('addTx')}</Button>;
  return <StateEmpty title={t('empty', { m: monthLabel(month, lang) })} body={t('emptyBody')} action={action} />;
}
