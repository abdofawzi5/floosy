import SvgIcon from '@mui/material/SvgIcon';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';

export interface RatingToggleProps {
  /** true = yes, false = no, null = not rated. */
  value: boolean | null;
  /** Accessible name of the group. */
  label: string;
  yesLabel: string;
  noLabel: string;
  /** Pressing the selected button clears it (null). */
  onChange: (value: boolean | null) => void;
  disabled?: boolean;
}

const CHECK = 'M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z';
const CROSS = 'M19 6.4 17.6 5 12 10.6 6.4 5 5 6.4 10.6 12 5 17.6 6.4 19 12 13.4 17.6 19 19 17.6 13.4 12z';

export function RatingToggle({ value, label, yesLabel, noLabel, onChange, disabled }: RatingToggleProps) {
  const selected = value === null ? null : value ? 'yes' : 'no';
  return (
    <ToggleButtonGroup
      exclusive
      disabled={disabled}
      aria-label={label}
      value={selected}
      onChange={(_event, next: 'yes' | 'no' | null) => onChange(next === null ? null : next === 'yes')}
    >
      <ToggleButton value="yes">
        <SvgIcon fontSize="small" aria-hidden><path d={CHECK} /></SvgIcon>
        {yesLabel}
      </ToggleButton>
      <ToggleButton value="no">
        <SvgIcon fontSize="small" aria-hidden><path d={CROSS} /></SvgIcon>
        {noLabel}
      </ToggleButton>
    </ToggleButtonGroup>
  );
}
