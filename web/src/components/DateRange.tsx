import Box from '@mui/material/Box';
import FormHelperText from '@mui/material/FormHelperText';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import type { RangePreset } from '../services/dates';
import { activePreset, rangeIssue, type RangeIssue } from '../services/dateRangeIssue';

export interface DateRangeLabels extends Record<Exclude<RangeIssue, ''>, string> {
  from: string;
  to: string;
  incl: string;
  group: string;
  presets: string;
  showing: string;
}

interface Props {
  from: string;
  to: string;
  /** Fires on every edit or preset pick; the caller decides what to keep. */
  onChange: (range: { from: string; to: string }) => void;
  presets: RangePreset[];
  labels: DateRangeLabels;
  /** Optional line under the inputs, e.g. "12 days". */
  summary?: string;
  id?: string;
  /** Both ends empty is allowed (no range); only a half-filled pair is an error. */
  optional?: boolean;
}

/** The one date-range control: preset buttons, from/to date inputs, inline error. */
export function DateRange({ from, to, onChange, presets, labels, summary, id = 'dr', optional = false }: Props) {
  const issue = optional && !from && !to ? '' : rangeIssue(from, to);
  const errorId = `${id}-e`;
  const field = (key: 'from' | 'to') => (
    <TextField
      id={`${id}-${key}`}
      type="date"
      label={labels[key]}
      value={key === 'from' ? from : to}
      onChange={(e) => onChange({ from, to, [key]: e.target.value })}
      error={issue !== ''}
      className="min-w-44 flex-1"
      slotProps={{
        inputLabel: { shrink: true },
        htmlInput: { dir: 'ltr', 'aria-describedby': issue ? errorId : undefined },
      }}
    />
  );
  return (
    <Box role="group" aria-label={labels.group} className="flex flex-col gap-3">
      <ToggleButtonGroup
        exclusive
        size="small"
        aria-label={labels.presets}
        value={activePreset(presets, from, to)}
        onChange={(_, v: string | null) => { const p = presets.find((x) => x.value === v); if (p) onChange(p.range()); }}
        className="flex-wrap"
      >
        {presets.map((p) => <ToggleButton key={p.value} value={p.value}>{p.label}</ToggleButton>)}
      </ToggleButtonGroup>
      <Box className="flex flex-wrap gap-3">{field('from')}{field('to')}</Box>
      <FormHelperText id={errorId} error={issue !== ''} aria-live="polite">
        {issue ? labels[issue] : [summary, labels.incl].filter(Boolean).join(' ')}
      </FormHelperText>
    </Box>
  );
}
