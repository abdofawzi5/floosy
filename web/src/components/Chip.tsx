import MuiChip from '@mui/material/Chip';
import SvgIcon, { type SvgIconProps } from '@mui/material/SvgIcon';
import type { Theme } from '@mui/material/styles';
import { isLegibleOnSurface } from '../services/color';
import { AppIcon } from './AppIcon';
import type { ReactElement, ReactNode } from 'react';

export type ChipTone = 'success' | 'warning' | 'error' | 'info';

export type ChipProps = {
  label: ReactNode;
  icon?: ReactElement;
  /** Colours only the icon; the fill stays neutral (ui-ux-standards §6). */
  tone?: ChipTone;
  /** Adds a remove control; `removeLabel` names it for assistive tech. */
  onRemove?: () => void;
  removeLabel?: string;
  onClick?: () => void;
  selected?: boolean;
  /** Reported as aria-pressed when the chip toggles. */
  pressed?: boolean;
  /** Makes this a filter chip: its icon takes this CSS colour; selected, the icon becomes a check. */
  color?: string;
  title?: string;
  className?: string;
  disabled?: boolean;
};

// MUI injects onClick/className into deleteIcon; they must reach the root or remove never fires.
const CloseGlyph = ({ label, ...injected }: { label?: string } & SvgIconProps) => (
  <SvgIcon fontSize="small" titleAccess={label} {...injected}>
    <path d="M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
  </SvgIcon>
);

// Material 3 filter chip: outlined and plain until selected, then a tonal fill with a check.
const filter = (color: string) => ({
  bgcolor: 'transparent',
  borderColor: (t: Theme) => t.vars.palette.borderStrong,
  '& .MuiChip-icon': { color: (t: Theme) => (isLegibleOnSurface(color, t.palette.mode) ? color : t.vars.palette.text.primary) },
  '&:hover, &:focus-visible': { bgcolor: (t: Theme) => t.vars.palette.surfaceSunken },
  '&.Mui-selected, &.Mui-selected:hover': { bgcolor: (t: Theme) => t.vars.palette.primary.light, borderColor: 'transparent', '& .MuiChip-icon': { color: (t: Theme) => t.vars.palette.primary.main } },
});

// Status text is information: wrap it, never cut it with an ellipsis.
const wrap = { height: 'auto', minHeight: 32, '& .MuiChip-label': { whiteSpace: 'normal', overflow: 'visible', textOverflow: 'clip', py: 0.5 } };

export function Chip({ label, icon, tone, onRemove, removeLabel, onClick, selected, pressed, color, title, className, disabled }: ChipProps) {
  return (
    <MuiChip
      label={label}
      icon={color && selected ? <AppIcon name="check" /> : icon}
      onClick={onClick}
      onDelete={onRemove}
      deleteIcon={<CloseGlyph label={removeLabel} />}
      title={title}
      disabled={disabled}
      aria-pressed={pressed}
      className={[className, selected ? 'Mui-selected' : ''].filter(Boolean).join(' ') || undefined}
      sx={[wrap, ...(color ? [filter(color)] : tone ? [{ '& .MuiChip-icon': { color: (t: Theme) => t.vars.palette[tone].main } }] : [])]}
    />
  );
}
