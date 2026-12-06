import IconButton from '@mui/material/IconButton';
import { AppIcon } from './AppIcon';

type Props = {
  /** The accessible name, e.g. "Show charges of Acme". */
  label: string;
  onClick: () => void;
};

/** The receipt icon button that opens a merchant's charges. Passed as `action` to a row, never placed inside one. */
export function ChargesButton({ label, onClick }: Props) {
  return (
    <IconButton aria-label={label} title={label} onClick={onClick} sx={{ width: 44, height: 44 }}>
      <AppIcon name="receipt" />
    </IconButton>
  );
}
