import Badge from '@mui/material/Badge';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import { AppIcon } from '../../components/AppIcon';
import { Chip } from '../../components/Chip';
import type { useTransactionsPage } from './useTransactionsPage';

type Props = { page: ReturnType<typeof useTransactionsPage>; onOpenFilters: () => void };

/** Search, the Filters button (count badge), then removable chips with Clear all. */
export function TransactionsToolbar({ page, onOpenFilters }: Props) {
  const { t, chips, filterCount, hiddenList, search, setSearch, clearAll } = page;
  return (
    <>
      <div role="search" className="mb-3 flex flex-wrap items-center gap-2">
        {!hiddenList && (
          <TextField
            type="search" size="small" className="min-w-48 flex-1" value={search} placeholder={t('search')} autoComplete="off"
            onChange={(e) => setSearch(e.target.value)} slotProps={{ htmlInput: { 'aria-label': t('search'), maxLength: 100, dir: 'auto' } }}
          />
        )}
        <Badge badgeContent={filterCount} color="primary">
          <Button variant="outlined" startIcon={<AppIcon name="sliders-horizontal" />} aria-haspopup="dialog" onClick={onOpenFilters} sx={{ minHeight: 44 }}>
            {t('filters')}
          </Button>
        </Badge>
      </div>
      {chips.length > 0 && (
        <div role="group" aria-label={t('active')} className="mb-3 flex flex-wrap items-center gap-2">
          {chips.map((c) => (
            <Chip key={c.key} label={c.label} icon={c.bare ? <AppIcon name={c.key === 'acct' ? 'credit-card' : 'store'} /> : undefined} onRemove={c.remove} removeLabel={c.removeLabel} />
          ))}
          <Button onClick={clearAll}>{t('clearAll')}</Button>
        </div>
      )}
    </>
  );
}
