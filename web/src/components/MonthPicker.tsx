import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';
import MenuItem from '@mui/material/MenuItem';
import SvgIcon from '@mui/material/SvgIcon';
import TextField from '@mui/material/TextField';
import type { Lang } from '../i18n/dateControls';
import { monthLabel } from '../services/format';

export interface MonthPickerLabels {
  month: string;
  prev: string;
  next: string;
}

interface Props {
  /** Ascending 'YYYY-MM' list. */
  months: string[];
  /** Selected 'YYYY-MM'. */
  value: string;
  onChange: (month: string) => void;
  lang: Lang;
  labels: MonthPickerLabels;
}

/** The one month picker: previous / dropdown / next. Chevrons mirror in RTL. */
export function MonthPicker({ months, value, onChange, lang, labels }: Props) {
  const i = months.indexOf(value);
  const step = (d: number) => { const m = months[i + d]; if (m) onChange(m); };
  const mirror = (theme: { direction: string }) => ({ transform: theme.direction === 'rtl' ? 'scaleX(-1)' : 'none' });
  return (
    <Box role="group" aria-label={labels.month} className="flex items-center gap-2">
      <IconButton aria-label={labels.prev} disabled={i <= 0} onClick={() => step(-1)} sx={mirror}>
        <SvgIcon><path d="M15.41 7.41 14 6l-6 6 6 6 1.41-1.41L10.83 12z" /></SvgIcon>
      </IconButton>
      <TextField select size="small" label={labels.month} value={value} onChange={(e) => onChange(e.target.value)} className="min-w-44">
        {[...months].reverse().map((m) => <MenuItem key={m} value={m}>{monthLabel(m, lang)}</MenuItem>)}
      </TextField>
      <IconButton aria-label={labels.next} disabled={i < 0 || i >= months.length - 1} onClick={() => step(1)} sx={mirror}>
        <SvgIcon><path d="M10 6 8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z" /></SvgIcon>
      </IconButton>
      <span className="sr-only" aria-live="polite">{monthLabel(value, lang)}</span>
    </Box>
  );
}
