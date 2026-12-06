import IconButton from '@mui/material/IconButton';
import { AppIcon } from './AppIcon';

type Props = {
  /** Icon name (Lucide). */
  icon: string;
  /** The accessible name and tooltip, e.g. "Rename Acme". */
  label: string;
  onClick: () => void;
};

/** The one 44px icon action button: row pencils, receipt, merge, close. */
export function IconActionButton({ icon, label, onClick }: Props) {
  return (
    <IconButton aria-label={label} title={label} onClick={onClick} sx={{ width: 44, height: 44 }}>
      <AppIcon name={icon} />
    </IconButton>
  );
}
