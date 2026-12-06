import FormControlLabel from '@mui/material/FormControlLabel';
import MuiSwitch from '@mui/material/Switch';

export interface SwitchProps {
  checked: boolean;
  /** Visible text; the caller supplies it (already translated). */
  label: string;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}

export function Switch({ checked, label, onChange, disabled }: SwitchProps) {
  return (
    <FormControlLabel
      label={label}
      disabled={disabled}
      control={<MuiSwitch checked={checked} onChange={(_event, next) => onChange(next)} />}
    />
  );
}
