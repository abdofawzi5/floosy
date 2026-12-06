import { AppDialog } from '../../components/AppDialog';
import { Combobox } from '../../components/Combobox';
import { toShow } from '../../services/transactionFilters';
import type { useTransactionsPage } from './useTransactionsPage';

type Page = ReturnType<typeof useTransactionsPage>;
type Props = { open: boolean; onClose: () => void; page: Page };

/** The filter sheet: show, and (unless the Hidden list is on) category, account and tag. */
export function TransactionFiltersDialog({ open, onClose, page }: Props) {
  const { t, f, options, change, hiddenList } = page;
  const common = { noOptionsText: t('noOptions'), clearText: t('clear'), openText: t('open'), closeText: t('close') };
  return (
    <AppDialog open={open} title={t('filters')} closeLabel={t('close')} cancelLabel={t('close')} onClose={onClose} primary={{ label: t('done'), onClick: onClose }}>
      <div className="flex flex-col gap-4">
        <Combobox {...common} label={t('show')} options={options.show} value={f.show} onChange={(v) => change('show', toShow(v))} />
        {!hiddenList && (
          <>
            <Combobox {...common} label={t('cat')} options={options.cat} value={f.cat} searchMin={0} onChange={(v) => change('cat', v ?? '')} />
            <Combobox {...common} label={t('acct')} options={options.acct} value={f.acct} onChange={(v) => change('acct', v ?? '')} />
            <Combobox {...common} label={t('tag')} options={options.tag} value={f.tag} onChange={(v) => change('tag', v ?? '')} />
          </>
        )}
      </div>
    </AppDialog>
  );
}
