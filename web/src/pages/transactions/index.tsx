import { useState } from 'react';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { AppIcon } from '../../components/AppIcon';
import { MonthPicker } from '../../components/MonthPicker';
import { PageHeader } from '../../components/PageHeader';
import { useUiStore } from '../../stores/uiStore';
import { TransactionFiltersDialog } from '../../features/transactions/TransactionFiltersDialog';
import { TransactionList } from '../../features/transactions/TransactionList';
import { TX_DIALOG as DIALOG } from '../../services/txDialogIds';
import { TransactionsToolbar } from '../../features/transactions/TransactionsToolbar';
import { useTransactionsPage } from '../../features/transactions/useTransactionsPage';
import type { PageProps } from '../../services/routes';

export default function TransactionsPage({ params }: PageProps) {
  const page = useTransactionsPage(params);
  const { t, lang, f, months, hiddenList, all } = page;
  const [filtersOpen, setFiltersOpen] = useState(false);
  const openDialog = useUiStore((s) => s.openDialog);
  const showMonth = !hiddenList && !all;
  return (
    <>
      {all && (
        <Button component="a" href={page.backHref} startIcon={<AppIcon name="chevron-left" />} sx={{ mb: 1, minHeight: 44 }}>{page.backLabel}</Button>
      )}
      <PageHeader
        title={t('title')} updated={page.latest}
        month={showMonth ? <MonthPicker months={months} value={f.month} onChange={page.setMonth} lang={lang} labels={{ month: t('month'), prev: t('prev'), next: t('next') }} /> : undefined}
        actions={<Button variant="outlined" startIcon={<AppIcon name="plus" />} onClick={() => openDialog(DIALOG.add)} sx={{ minHeight: 44 }}>{t('add')}</Button>}
      />
      {all && !page.list.isPending && <Typography color="text.secondary" className="mb-2">{page.allSummary}</Typography>}
      <TransactionsToolbar page={page} onOpenFilters={() => setFiltersOpen(true)} />
      {all && <Typography variant="body2" color="text.secondary" className="mb-2">{page.allNote}</Typography>}
      {!page.list.isPending && !page.list.isError && page.total > 0 && (
        <Typography variant="body2" color="text.secondary" role="status" aria-live="polite" className="mb-2">{page.status}</Typography>
      )}
      <TransactionList page={page} />
      <TransactionFiltersDialog open={filtersOpen} onClose={() => setFiltersOpen(false)} page={page} />
    </>
  );
}
