import { useState } from 'react';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import type { ComboOption } from '../../components/Combobox';
import { CategoryPick } from './CategoryPick';
import type { ReviewT } from './shared';

type Props = {
  selected: number;
  options: ComboOption[];
  t: ReviewT;
  assignLabel: string;
  /** A write is in flight: Assign is disabled. */
  busy: boolean;
  onAssign: (category: string) => void;
  onClear: () => void;
};

/** Appears while rows are selected: one category for all of them, one write. The only shadow here is the popover elevation. */
export function BulkBar({ selected, options, t, assignLabel, busy, onAssign, onClear }: Props) {
  const [pick, setPick] = useState<string | null>(null);
  const [warn, setWarn] = useState(false);
  const label = t('n_sel', { n: selected });
  return (
    <Paper role="region" aria-label={label} elevation={0} className="sticky top-2 z-10 mb-3 flex flex-col gap-2 p-3 sm:flex-row sm:items-center"
      sx={{ boxShadow: 'var(--elevation-popover)' }}>
      <Typography sx={{ fontWeight: 600 }}>{label}</Typography>
      <div className="min-w-0 flex-1">
        <CategoryPick label={t('cat_for', { m: label })} value={pick} options={options} t={t} onChange={(v) => { setPick(v); setWarn(false); }} />
        {warn && <Typography role="alert" variant="body2" color="error">{t('pick_first')}</Typography>}
      </div>
      <div className="flex gap-2">
        <Button variant="contained" sx={{ minHeight: 44 }} disabled={busy} onClick={() => (pick ? onAssign(pick) : setWarn(true))}>{assignLabel}</Button>
        <Button sx={{ minHeight: 44 }} onClick={onClear}>{t('clear')}</Button>
      </div>
    </Paper>
  );
}
