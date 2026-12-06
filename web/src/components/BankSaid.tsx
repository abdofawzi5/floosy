import { Ltr } from './Ltr';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';

type Props = {
  /** What the bank said, already formatted. */
  value: string;
  /** "Bank said:" */
  label: string;
  resetLabel: string;
  /** Names the field for assistive tech, e.g. "Reset Amount to what the bank said". */
  resetAria: string;
  onReset: () => void;
};

/** The "Bank said: value" line under a field the owner changed, with its Reset button. Show it only while the field differs. */
export function BankSaid({ value, label, resetLabel, resetAria, onReset }: Props) {
  return (
    <Typography variant="body2" color="text.secondary" className="flex flex-wrap items-center gap-2">
      <span>{label} <Ltr>{value}</Ltr></span>
      <Button size="small" aria-label={resetAria} onClick={onReset} sx={{ minHeight: 44 }}>{resetLabel}</Button>
    </Typography>
  );
}
